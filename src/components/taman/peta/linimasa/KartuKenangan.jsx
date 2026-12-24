/**
 * Kartu kenangan di buku cap: digambar ke kanvas dari catatan perjalanan di
 * perangkat ini saja (cerita yang tamat, lubang karcis, lentera), dan bisa
 * disimpan sebagai gambar. Terbuka setelah cerita Terminal Senja tamat.
 */
import { useEffect, useRef, useSyncExternalStore } from 'react';
import { CERITA_PULAU, pernahTamat } from './ceritaPulau';
import { getSenja, subscribeSenja, tamatSenja } from './jejakSenja';
import { BAB, getKarcis, subscribeKarcis } from './karcis';
import { getLentera, subscribeLentera } from './lenteraHarapan';

const W = 900;
const H = 1200;
const SERIF = '"Fraunces Variable", Georgia, serif';
const SANS = 'system-ui, sans-serif';
const KERTAS = '#f7ead0';
const WARNA = { bandung: '#5f9a7a', tunas: '#7a9a4a', sorot: '#c8506a', langit: '#6a78b8', mimpi: '#d9785a', senja: '#b0563c' };
// Rel berkelok dari kota di kanan bawah ke terminal di kiri atas.
const LETAK = [[716, 742], [560, 838], [372, 822], [236, 712], [214, 556], [314, 424]];
const KOTA = [664, 566];

/** Nama tempat dengan tepi sewarna kertas, supaya garis rute tidak menembus hurufnya. */
function nama(c, teks, x, y) {
  c.save();
  c.strokeStyle = KERTAS;
  c.lineWidth = 14;
  c.lineJoin = 'round';
  c.strokeText(teks, x, y);
  c.restore();
  c.fillText(teks, x, y);
}

/** Bunga aprikot lima kelopak. */
function bunga(c, x, y, r, isi, garis) {
  c.beginPath();
  for (let k = 0; k < 5; k++) {
    const a = (k / 5) * Math.PI * 2 - Math.PI / 2;
    c.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
    c.arc(x + Math.cos(a) * r * 0.55, y + Math.sin(a) * r * 0.55, r * 0.42, 0, Math.PI * 2);
  }
  if (isi) {
    c.fillStyle = isi;
    c.fill();
    c.fillStyle = '#f0c860';
    c.beginPath();
    c.arc(x, y, r * 0.2, 0, Math.PI * 2);
    c.fill();
  } else {
    c.strokeStyle = garis;
    c.lineWidth = 2;
    c.stroke();
  }
}

export function gambarKartu(c, { lubang, tamat, lentera, tanggal }) {
  c.fillStyle = KERTAS;
  c.fillRect(0, 0, W, H);
  // Senja di atas laut, sepertiga atas kartu.
  const langit = c.createLinearGradient(0, 0, 0, 330);
  langit.addColorStop(0, '#5b4a78');
  langit.addColorStop(0.55, '#d9785a');
  langit.addColorStop(1, '#f6c98a');
  c.fillStyle = langit;
  c.fillRect(0, 0, W, 300);
  c.fillStyle = '#ffe6b0';
  c.beginPath();
  c.arc(W / 2, 300, 74, Math.PI, 0);
  c.fill();
  c.textAlign = 'center';
  c.fillStyle = '#fff6e4';
  c.font = `600 66px ${SERIF}`;
  c.fillText('Kereta Kenangan', W / 2, 128);
  c.font = `400 27px ${SANS}`;
  c.fillText('Perjalananku di Armeniaca', W / 2, 176);
  // Rel dan perhentian.
  c.strokeStyle = '#8a6a4a';
  c.lineWidth = 5;
  c.setLineDash([16, 10]);
  c.beginPath();
  c.moveTo(...KOTA);
  let q = KOTA;
  for (const p of LETAK) {
    const mx = (q[0] + p[0]) / 2 + (p[1] - q[1]) * -0.18;
    const my = (q[1] + p[1]) / 2 + (p[0] - q[0]) * 0.18;
    c.quadraticCurveTo(mx, my, ...p);
    q = p;
  }
  c.stroke();
  c.setLineDash([]);
  bunga(c, ...KOTA, 46, lubang.length === BAB.length ? '#f0a0a4' : '#e8cfae');
  c.fillStyle = '#3a2418';
  c.font = `600 25px ${SANS}`;
  nama(c, 'Kota', KOTA[0], KOTA[1] + 80);
  BAB.forEach((b, i) => {
    const [x, y] = LETAK[i];
    const ada = lubang.includes(b.id);
    c.fillStyle = ada ? WARNA[b.id] : '#f7ead0';
    c.strokeStyle = WARNA[b.id];
    c.lineWidth = 4;
    c.beginPath();
    c.arc(x, y, 34, 0, Math.PI * 2);
    c.fill();
    c.stroke();
    if (tamat.includes(b.id)) bunga(c, x, y, 26, ada ? '#fff2dc' : '#f0a98c');
    c.fillStyle = '#3a2418';
    nama(c, b.nama, x, y + 68);
  });
  c.font = `500 31px ${SERIF}`;
  c.fillText(`${tamat.length} dari ${CERITA_PULAU.length} cerita dijalani sampai akhir`, W / 2, 1000);
  c.font = `400 25px ${SANS}`;
  c.fillText(`${lubang.length} dari ${BAB.length} lubang karcis${lentera ? `, ${lentera} lentera harapan di langit` : ''}`, W / 2, 1042);
  c.fillStyle = 'rgba(58,36,24,.7)';
  c.font = `400 22px ${SANS}`;
  c.fillText(tanggal, W / 2, 1108);
  c.fillText('Karya penggemar, bukan barang resmi', W / 2, 1140);
}

export default function KartuKenangan() {
  useSyncExternalStore(subscribeSenja, getSenja);
  const { lubang } = useSyncExternalStore(subscribeKarcis, getKarcis);
  const { lanterns } = useSyncExternalStore(subscribeLentera, getLentera);
  const jadi = tamatSenja() || pernahTamat('senja');
  const ref = useRef(null);
  const tamat = CERITA_PULAU.filter((C) => pernahTamat(C.id)).map((C) => C.id);
  const kunci = `${jadi}|${lubang.join()}|${tamat.join()}|${lanterns.length}`;
  useEffect(() => {
    if (!jadi) return undefined;
    let hidup = true;
    const gambar = () => {
      const c = ref.current?.getContext('2d');
      if (hidup && c) gambarKartu(c, { lubang, tamat, lentera: lanterns.length, tanggal: new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }) });
    };
    gambar();
    document.fonts?.ready.then(gambar);
    return () => {
      hidup = false;
    };
    // `kunci` mewakili semua isi kartunya.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kunci]);
  const simpan = () => {
    ref.current.toBlob((b) => {
      if (!b) return;
      const u = URL.createObjectURL(b);
      const a = Object.assign(document.createElement('a'), { href: u, download: 'kartu-kenangan-armeniaca.png' });
      a.click();
      setTimeout(() => URL.revokeObjectURL(u), 1000);
    });
  };
  return (
    <section className="mt-6">
      <h3 className="text-lg font-semibold" style={{ fontFamily: SERIF }}>
        Kartu kenangan
      </h3>
      {jadi ? (
        <div className="mt-2 flex flex-col items-start gap-4 sm:flex-row sm:items-end">
          <canvas ref={ref} width={W} height={H} role="img" aria-label={`Kartu kenangan: ${tamat.length} cerita tamat, ${lubang.length} lubang karcis`} className="w-56 max-w-full rounded-md shadow-lg" />
          <div className="max-w-xs text-sm">
            <p className="opacity-80">Dibuat dari perjalananmu sendiri. Isinya bertambah tiap kali ada cerita yang tamat.</p>
            <button
              type="button"
              onClick={simpan}
              className="mt-3 h-11 rounded-full bg-[#b0563c] px-5 font-semibold text-[#fff6e4] hover:bg-[#98462f] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3a2a20]"
            >
              Simpan gambar
            </button>
          </div>
        </div>
      ) : (
        <p className="mt-1 text-sm opacity-75">Tamatkan cerita di Terminal Senja untuk mendapatkannya.</p>
      )}
    </section>
  );
}
