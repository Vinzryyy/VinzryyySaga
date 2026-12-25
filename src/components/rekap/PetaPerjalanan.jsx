/**
 * Ke mana saja Eli di 2026: daftar persinggahannya menurut tanggal, dan peta
 * yang ikut bergerak. Selama daftarnya digulir, duyungnya berenang ke kota yang
 * sedang dibaca dan kilometernya bertambah.
 *
 * Kota, acara, dan jaraknya dari lib/perjalanan.js, sama dengan Wrapped 2026.
 * Petanya gambar yang dihitung dari data/petaIndonesia.js.
 */

import { useEffect, useMemo, useRef, useState } from 'react';
import { KOTA_2026 } from '../../data/perjalanan2026';
import { daftarSinggah, garisRuas } from '../../lib/perjalanan';
import gambarPeta from '../../assets/rekap/peta.webp';
import { buatDuyungKecil } from './duyungKecil';
import './petaPerjalanan.css';

/** Bagian bumi di gambar petanya: [bujur barat, lintang selatan, bujur timur, lintang utara]. */
const KAWASAN = [104.4, -10.8, 127.2, 4.1];
const [LEBAR, TINGGI] = [1140, 745];
/** Letak nama kotanya dari titiknya. Tangerang dan Bekasi menempel di Jakarta, jadi hanya ditulis kalau sedang didatangi. */
const SISI = { belitung: 'kanan', surabaya: 'atas', yogyakarta: 'bawah-kanan', bali: 'kanan' };
const MENEMPEL = ['tangerang', 'bekasi'];
const TITIK = 48; // titik per ruas
const MENU = 76; // tinggi menu situsnya, px; sama dengan `top` di petaPerjalanan.css
const CEPAT = 7; // paling banyak sekian ruas per detik, kalau daftarnya dilompati

const fmt = (n) => Math.round(n).toLocaleString('id-ID');
const jepit = (x, a, b) => Math.max(a, Math.min(b, x));
/** [bujur, lintang] → letak di peta, 0 sampai 1. */
const diPeta = ([b, l]) => [(b - KAWASAN[0]) / (KAWASAN[2] - KAWASAN[0]), (KAWASAN[3] - l) / (KAWASAN[3] - KAWASAN[1])];
const path = (T) => (T.length > 1 ? `M${T.map(([x, y]) => `${(x * LEBAR).toFixed(1)} ${(y * TINGGI).toFixed(1)}`).join('L')}` : '');
const tenangkah = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Bagian layar yang sedang dibaca. bawahPeta: 0 kalau petanya di samping daftarnya. */
const garisBaca = (bawahPeta) => {
  const atas = bawahPeta || MENU;
  return atas + (window.innerHeight - atas) * (bawahPeta ? 0.3 : 0.45);
};

/** Titik di antara titik-titik L yang jaraknya sama, f dari 0 sampai 1. */
const diRute = (L, f) => {
  const k = Math.min(L.length - 2, Math.floor(f * (L.length - 1)));
  const g = f * (L.length - 1) - k;
  return [0, 1].map((j) => L[k][j] + (L[k + 1][j] - L[k][j]) * g);
};

export default function PetaPerjalanan({ perjalanan }) {
  const { ruas, kota, km } = perjalanan;
  const daftar = useMemo(() => daftarSinggah(perjalanan), [perjalanan]);
  const rute = useMemo(() => ruas.map((r) => garisRuas(r.dari, r.ke, TITIK).titik.map(diPeta)), [ruas]);
  const semua = useMemo(() => rute.map(path).join(''), [rute]);
  // letaknya di urutan singgah: 3 berarti di persinggahan ke-3, 3.5 di tengah jalan ke persinggahan ke-4
  const [letak, setLetak] = useState(0);
  const el = useRef({});
  const pasang = (nama) => (node) => { el.current[nama] = node; };

  useEffect(() => {
    const { akar, tempel, peta, kanvas, urutan, lewat, jalan, angka } = el.current;
    const duyung = buatDuyungKecil(kanvas);
    if (!duyung) return undefined;
    const tenang = tenangkah();
    const n = ruas.length;
    const kmSebelum = ruas.map((_, i) => ruas.slice(0, i).reduce((a, r) => a + r.km, 0));
    let W = 0;
    let H = 0;
    let satuKolom = true;
    let menempel = 0; // px dari atas layar
    let batas = []; // tiap ruas di daftarnya: [mulai, sampai], px dari atas daftar
    let s = 0;
    let digambar = -1;
    let lalu = 0;
    let id = 0;

    const ukur = () => {
      W = peta.clientWidth;
      H = peta.clientHeight;
      satuKolom = tempel.offsetWidth > akar.clientWidth * 0.8;
      menempel = parseFloat(getComputedStyle(tempel).top);
      const atas = urutan.getBoundingClientRect().top;
      batas = [...urutan.querySelectorAll('.pj-ruas')].map((x) => {
        const q = x.getBoundingClientRect();
        return [q.top - atas, q.bottom - atas];
      });
      duyung.ukuran(jepit(W * 0.07, 17, 34), Math.min(3, window.devicePixelRatio || 1));
      digambar = -1;
    };

    /** Bagian daftar yang sedang dibaca, dalam urutan singgah. */
    const dibaca = () => {
      const q = tempel.getBoundingClientRect();
      akar.toggleAttribute('data-menempel', satuKolom && q.top <= menempel + 1);
      const y = garisBaca(satuKolom ? q.bottom : 0) - urutan.getBoundingClientRect().top;
      const i = batas.findIndex(([, b]) => y < b);
      if (i < 0) return n;
      return i + jepit((y - batas[i][0]) / (batas[i][1] - batas[i][0]), 0, 1);
    };

    const pindah = (dt) => {
      if (s !== digambar) {
        const i = Math.min(n - 1, Math.floor(s));
        const f = s - i;
        const k = Math.floor(f * TITIK);
        lewat.setAttribute('d', rute.slice(0, i).map(path).join(''));
        jalan.setAttribute('d', path([...rute[i].slice(0, k + 1), diRute(rute[i], f)]));
        angka.textContent = fmt(kmSebelum[i] + ruas[i].km * f);
        setLetak(f > 0.02 && f < 0.98 ? i + 0.5 : Math.round(s));
        digambar = s;
      }
      const i = Math.min(n - 1, Math.floor(s));
      const [x, y] = diRute(rute[i], s - i);
      duyung.ke(x * W, y * H, dt);
      duyung.gambar(dt);
    };

    const langkah = (t) => {
      id = requestAnimationFrame(langkah);
      const dt = jepit((t - lalu) / 1000, 0, 0.05);
      lalu = t;
      const tuju = dibaca();
      if (tenang) {
        if (Math.round(tuju) === digambar) return;
        // tanpa gerak: langsung di kotanya, ekornya mengikuti arah datangnya
        const baru = Math.round(tuju);
        const L = rute[Math.max(0, baru - 1)];
        if (baru > 0) L.forEach(([x, y]) => duyung.ke(x * W, y * H, 0));
        s = baru;
        pindah(0);
        return;
      }
      s += jepit((tuju - s) * (1 - Math.exp(-dt * 7)), -CEPAT * dt, CEPAT * dt);
      if (Math.abs(tuju - s) < 0.001) s = tuju;
      pindah(dt);
    };

    const ukuran = new ResizeObserver(ukur);
    ukuran.observe(peta);
    ukuran.observe(urutan);
    let dimuat = false;
    const terlihat = new IntersectionObserver(([x]) => {
      cancelAnimationFrame(id);
      if (!x.isIntersecting) return;
      if (!dimuat) {
        dimuat = true;
        duyung.muat().then(() => { digambar = -1; }, () => {}); // tanpa gambarnya, garis rutenya tetap jalan
      }
      id = requestAnimationFrame(langkah);
    }, { rootMargin: '300px 0px' });
    terlihat.observe(akar);
    return () => {
      cancelAnimationFrame(id);
      ukuran.disconnect();
      terlihat.disconnect();
    };
  }, [ruas, rute]);

  /** Menggulir daftarnya ke persinggahan berikutnya di kota itu. */
  const lihat = (id) => {
    const cocok = daftar.flatMap((x, i) => (x.kota === id ? [i] : []));
    const i = cocok.find((x) => x > letak) ?? cocok[0];
    const { akar, tempel, urutan } = el.current;
    const satuKolom = tempel.offsetWidth > akar.clientWidth * 0.8;
    const tuju = urutan.children[i].querySelector('.pj-singgah').getBoundingClientRect();
    const geser = tuju.top + Math.min(tuju.height / 2, 40) - garisBaca(satuKolom ? MENU + tempel.offsetHeight : 0);
    window.scrollTo({ top: window.scrollY + geser, behavior: tenangkah() ? 'auto' : 'smooth' });
  };

  const di = Math.floor(letak);
  const berenang = letak !== di;
  const sampai = Math.ceil(letak);
  const didatangi = new Set(daftar.slice(0, di + 1).map((x) => x.kota));

  return (
    <div className="pj" ref={pasang('akar')}>
      <div className="pj-tempel" ref={pasang('tempel')}>
        <div className="pj-kartu">
          <div className="pj-peta" ref={pasang('peta')}>
            <img src={gambarPeta} width={LEBAR} height={TINGGI} alt="Peta laut dari Belitung sampai Manado" loading="lazy" decoding="async" />
            <svg viewBox={`0 0 ${LEBAR} ${TINGGI}`} preserveAspectRatio="none" aria-hidden="true">
              <path className="pj-semua" d={semua} />
              <path className="pj-lewat" ref={pasang('lewat')} />
              <path className="pj-lewat" ref={pasang('jalan')} />
            </svg>
            {kota.map(({ id, nama, km: jauh }) => {
              const [x, y] = diPeta(KOTA_2026[id].letak);
              const keterangan = jauh ? `${nama}, ${fmt(jauh)} km dari Jakarta` : nama;
              return (
                <button
                  key={id}
                  type="button"
                  className="pj-kota"
                  style={{ left: `${x * 100}%`, top: `${y * 100}%` }}
                  data-sisi={SISI[id] ?? 'bawah'}
                  data-di={daftar[sampai].kota === id || undefined}
                  data-sudah={didatangi.has(id) || undefined}
                  data-menempel={MENEMPEL.includes(id) || undefined}
                  title={keterangan}
                  aria-label={`${keterangan}. Lihat di daftar`}
                  onClick={() => lihat(id)}
                >
                  <span>{nama}</span>
                </button>
              );
            })}
            <canvas ref={pasang('kanvas')} aria-hidden="true" />
          </div>
          <p className="pj-hitung" aria-hidden="true">
            <span>{berenang && <span className="pj-asal">{daftar[di].nama} </span>}{berenang ? `ke ${daftar[sampai].nama}` : daftar[di].nama}</span>
            <span><b ref={pasang('angka')}>0</b> <span className="pj-dari">dari {fmt(km)} </span>km</span>
          </p>
        </div>
      </div>

      <ol className="pj-daftar" ref={pasang('urutan')}>
        {daftar.map((x, i) => (
          <li key={x.dari} data-di={i === sampai || undefined} data-sudah={i <= di || undefined}>
            {i > 0 && (
              <p className="pj-ruas" style={{ '--km': x.km }}>
                <span className="sr-only">Dari {daftar[i - 1].nama} </span>
                {fmt(x.km)} km
              </p>
            )}
            <div className="pj-singgah">
              <div className="pj-kepala">
                <h3 className="font-header">{x.nama}</h3>
                <p>{x.tanggal}</p>
              </div>
              {x.show > 0 && <p className="pj-show">{x.show} show teater</p>}
              {x.acara.length > 0 && (
                <ul>
                  {x.acara.map((a) => (
                    <li key={a.tanggal + a.nama}>
                      {a.tanggal && <span className="pj-tgl">{a.tanggal}</span>}
                      <span>
                        {a.nama} {a.jenis && <em>{a.jenis}</em>}
                        {a.tempat && <small>{a.tempat}</small>}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
