#!/usr/bin/env node
/**
 * Hoodie Aprikot: siluet, garis, rib dan bordirnya digambar di sini; bayangan
 * kainnya dari tekstur gratis buatan BLUE & GREY (booth.pm/ja/items/6208458:
 * boleh diubah dan dipakai komersial, tidak boleh dibagikan ulang). Teksturnya
 * TIDAK disimpan di repo ini. Tulisan dan coretan aslinya tidak ikut.
 *
 *   python3 -I scripts/lemari-luaran/hoodie-aprikot.py <folder tekstur> <folder kerja>
 *   node scripts/lemari-luaran/hoodie-aprikot.mjs <folder kerja>     → assets/lemari/
 *   npm run build-lemari
 */
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { AX, cat, garis, lengan, lewat, n } from './luaran.mjs';

const KERJA = process.argv[2];
if (!KERJA) { console.error('usage: hoodie-aprikot.mjs <folder kerja>'); process.exit(1); }
const OUT = resolve(dirname(fileURLToPath(import.meta.url)), '../../assets/lemari');
const cermin=(g)=>`<g transform="translate(${AX} 0)">${g('a')}</g><g transform="translate(${AX} 0) scale(-1 1)">${g('b')}</g>`;
const svg=(i)=>`<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="2480" height="3508" viewBox="0 0 1240 1754">${i}</svg>`;
const bunga=(x,y,r)=>`<g transform="translate(${x} ${y})">${[0,72,144,216,288].map(d=>`<ellipse cx="0" cy="${-r*.62}" rx="${r*.42}" ry="${r*.5}" transform="rotate(${d})" fill="#ffd9c2" stroke="#d98a6a" stroke-width=".9"/>`).join('')}<circle r="${r*.24}" fill="#f2a65e"/></g>`;
const warnai=async(f,hex)=>{ const {data,info}=await sharp(resolve(KERJA, f)).raw().toBuffer({resolveWithObject:true}); if(hex) { const c=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));
 for(let i=0;i<data.length;i+=4){const v=(data[i]*.3+data[i+1]*.59+data[i+2]*.11)/240; for(let k=0;k<3;k++) data[i+k]=Math.min(255,Math.round(c[k]*Math.min(v,1)+(v>1?(255-c[k])*(v-1):0)));} }
 return `data:image/png;base64,${(await sharp(data,{raw:info}).png({compressionLevel:1}).toBuffer()).toString('base64')}`;};
async function hoodie(src,dasar,tint){
 const c=cat(dasar); if(src==='hitam'){c.garis='#17151a';c.dalam='#1b191e';c.teduh='#262329';}
 const [T,L,H]=await Promise.all(['tubuh','lengan','tudung'].map(d=>warnai(`${src}_${d}.png`,tint)));
 const im=(u)=>`<image xlink:href="${u}" x="${-AX}" y="0" width="1240" height="1754"/>`;
 const kn=[[112,383],[104,440],[108,500],[110,560],[113,622],[124,684],[133,745]], kr=[...kn].reverse().map(([u,y])=>[-u,y]);
 const badan=`${lewat(kn)}Q0 758 ${kr[0].join(' ')}${lewat(kr,'L')}Q-84 362 -48 356Q-34 392 0 420Q34 392 48 356Q84 362 112 383Z`;
 let rib='';for(let u=-124;u<=124;u+=7) rib+=`M${n(u*.965)} ${n(722+5*(1-(u/130)**2))}L${u} ${n(745+6*(1-(u/133)**2))}`;
 const tubuh=`<g transform="translate(${AX} 0)"><clipPath id="t"><path d="${badan}"/></clipPath><g clip-path="url(#t)">${im(T)}<path d="M-140 716Q0 730 140 716V780H-140Z" fill="${c.dasar}"/><path d="M-140 716Q0 730 140 716V723Q0 737 -140 723Z" fill="${c.teduh}"/><path d="${rib}" stroke="${c.dalam}" stroke-width="1" opacity=".7"/><path d="M126 400L96 440Q94 500 99 560Q100 640 116 716H190V400ZM-126 400L-96 440Q-94 500 -99 560Q-100 640 -116 716H-190V400Z" fill="${c.dalam}" opacity=".28"/>${garis('M-140 716Q0 730 140 716',c,1.2)}</g><path d="${badan}" fill="none" stroke="${c.garis}" stroke-width="1.7" stroke-linejoin="round"/>${bunga(52,494,12)}</g>`;
 // Lengan: bentuk dan manset dari lengan(), isinya tekstur.
 const kain=(k)=>`</g><g clip-path="url(#${k}l)">${k==='a'?im(L):`<g transform="scale(-1 1)">${im(L)}</g>`}<path d="${lewat([[82,462],[78,540],[91,588],[104,640],[116,692],[151,762],[182,806]])}L200 806${lewat([[178,762],[140,692],[127,640],[113,588],[96,540],[84,466]],'L')}Z" fill="${c.dalam}" opacity=".25"/>`;
 const lg=(k)=>lengan({longgar:20,manset:30,rib:true,trim:dasar,lenganHias:()=>kain(k)},c,k);
 const td=(k)=>`<clipPath id="h${k}"><path d="M0 436Q44 428 82 416Q106 404 119 384Q112 368 88 356Q58 341 33 345Q34 386 0 412Z"/></clipPath><path d="M0 436Q44 428 82 416Q106 404 119 384Q112 368 88 356Q58 341 33 345Q34 386 0 412Z" fill="${c.dasar}"/><g clip-path="url(#h${k})">${im(H)}</g><path d="M35 351Q58 355 78 372Q56 398 3 421L2 413Q33 388 35 351Z" fill="${c.dalam}"/><path d="M98 366Q92 392 60 415Q88 408 110 388Q108 376 98 366Z" fill="${c.teduh}" opacity=".7"/><path d="M0 436Q44 428 82 416Q106 404 119 384Q112 368 88 356Q58 341 33 345Q34 386 0 412Z" fill="none" stroke="${c.garis}" stroke-width="1.6"/>${garis('M78 372Q56 398 1 422M96 364Q88 392 58 415',c,1.1)}`;
 const tali=(k)=>{const d=k==='a'?'M22 424Q28 460 24 508':'M22 424Q27 456 25 494',y=k==='a'?508:494,x=k==='a'?24:25;return `<path d="${d}" stroke="${c.garis}" stroke-width="5" fill="none" stroke-linecap="round"/><path d="${d}" stroke="${src==='hitam'?'#e9e4ec':'#fffaf0'}" stroke-width="3.2" fill="none" stroke-linecap="round"/><path d="M${x-3} ${y-2}h6v9h-6Z" fill="#e8a27c" stroke="${c.garis}" stroke-width="1"/>`;};
 return svg(`${tubuh}${cermin(lg)}${cermin(td)}${cermin(tali)}`);
}
/** warna → [tekstur, warna dasar, warnai ulang?] */
const WARNA = { pink: ['pink', '#f0bfc0'], putih: ['putih', '#ebebf0'], hitam: ['hitam', '#343136'], lavender: ['putih', '#cfc2ee', '#d3c6f2'] };
for (const [i, [id, w]] of Object.entries(WARNA).entries()) {
  const nama = `top_hoodie-aprikot${i ? `-${id}` : ''}.png`;
  await sharp(Buffer.from(await hoodie(...w)), { limitInputPixels: false, unlimited: true }).resize(1240, 1754).png({ compressionLevel: 9 }).toFile(resolve(OUT, nama));
  console.log(nama);
}
