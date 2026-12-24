/* Layar pembuka /wrapped-2026: laut, Eli di gelembung duyungnya, dan judulnya sebagai gambar diam, supaya langsung ada yang dilihat
   selama 3D-nya diunduh. Isinya sama di dua tempat: di HTML halamannya (lib/wrappedOpening.js, tampil sebelum JavaScript jalan) dan di
   pages/Wrapped2026.jsx kalau halamannya dibuka dari dalam situs. Letaknya di pembuka.css. Tanpa DOM, jadi jalan juga di Node. */

export const ID_PEMBUKA = 'pembuka-wrapped';

/** Layar yang memakai letak HP. Sama dengan @media di wrapped.css dan `hp` di mesin.js. */
export const LAYAR_HP = '(max-width: 760px) and (max-aspect-ratio: 999/1000), (max-width: 760px) and (min-height: 521px), (max-aspect-ratio: 95/100)';

/** Gelembungnya di gambar duyung, untuk letak HP dan letak lebar: tengah dan jari-jarinya, dalam bagian dari lebar gambarnya. */
export const GELEMBUNG_DIAM = {
  hp: { x: 0.34868, y: 0.34439, r: 0.34446 },
  pc: { x: 0.33689, y: 0.33283, r: 0.33244 },
};

/** Gambar yang dipakai, nama berkasnya di assets/wrapped/. */
export const GAMBAR_PEMBUKA = { lautTegak: 'laut-tegak', lautLebar: 'laut-lebar', duyungHP: 'pembuka-duyung', duyungLebar: 'rata-laut', judul: 'pembuka-judul' };

/** Isi layarnya. Duyungnya ditulis lebih dulu, supaya diunduh lebih dulu. alamat: { lautTegak, … } menurut GAMBAR_PEMBUKA. */
export const isiPembuka = ({ lautTegak, lautLebar, duyungHP, duyungLebar, judul }) =>
  `<picture><source media="${LAYAR_HP}" srcset="${duyungHP}"><img class="duyung" src="${duyungLebar}" alt="" fetchpriority="high"></picture>`
  + `<img class="judul" src="${judul}" alt="" fetchpriority="high">`
  + `<picture><source media="(min-aspect-ratio: 1/1)" srcset="${lautLebar}"><img class="laut" src="${lautTegak}" alt="" fetchpriority="high"></picture>`
  + '<i></i><i></i><i></i><i></i><i></i><p>Airnya disiapkan dulu…</p>';
