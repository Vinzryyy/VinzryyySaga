/** Halaman-halaman Buku Perjalanan (isiBuku.js): peta rute, kota, dan enam pulau. */
import { useSyncExternalStore } from 'react';
import { getCaps, subscribeCaps } from './capStasiun';
import CapSvg from './CapTinta';
import { CeritaDiBuku, PenutupDiBuku } from './DaftarCerita';
import { HALAMAN, PULAU, berikutnya, jumlahSinggah, jumlahTemuan } from './isiBuku';
import { FotoStasiun, LembarDiBuku } from './FotoDiBuku';
import KartuKenangan from './KartuKenangan';
import { KarcisDiBuku } from './KartuKarcis';
import { getKisahRead, subscribeKisahRead } from './kisahRead';
import { ISLANDS, RAIL, STATIONS } from './layout';
import { BANDUNG } from './bandung';

const SERIF = { fontFamily: '"Fraunces Variable", Georgia, serif' };
const BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
const tgl = (iso) => {
  const d = new Date(iso);
  return `${d.getDate()} ${BULAN[d.getMonth()]} ${d.getFullYear()}`;
};
const miring = (id) => ((id.charCodeAt(0) * 37 + id.length * 11) % 13) - 6;
const tombol =
  'inline-flex h-11 items-center gap-2 rounded-full bg-[#a3483a] px-5 text-sm font-semibold text-[#fff6e4] hover:bg-[#8a3a2e] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3a2a20]';
export const useCaps = () => useSyncExternalStore(subscribeCaps, getCaps);

/** Dua muka buku: berdampingan di layar lebar, bertumpuk di layar sempit. */
const Muka = ({ kiri, kanan }) => (
  <div className="grid gap-x-14 gap-y-7 sm:grid-cols-2">
    <div className="min-w-0">{kiri}</div>
    <div className="min-w-0 space-y-6">{kanan}</div>
  </div>
);
const Judul = ({ children }) => (
  <h3 className="text-2xl font-semibold leading-tight" style={SERIF}>
    {children}
  </h3>
);
const Sub = ({ children }) => (
  <h4 className="text-lg font-semibold" style={SERIF}>
    {children}
  </h4>
);

// ------------------------------------------------------------ peta rute

const REL = RAIL.filter((_, i) => i % 6 === 0 || i === RAIL.length - 1).map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(1)} ${p.z.toFixed(1)}`).join('');
const DARATAN = [{ id: 'kota', x: 0, z: 0, r: 17.6, color: '#e2a05f' }, BANDUNG, ...ISLANDS];
/** Nama di peta: [teks, x, z, jangkar], di luar daratannya supaya tidak tertutup rel. */
const NAMA_PETA = [
  ['Kota', 0, 1, 'middle'],
  ['Bandung', BANDUNG.x, BANDUNG.z + BANDUNG.r + 4, 'middle'],
  ...ISLANDS.map((I) => (I.id === 'langit' || I.id === 'mimpi' ? [I.name.replace('Pulau ', ''), I.x - I.r - 1.6, I.z + 1.2, 'end'] : [I.name.replace('Pulau ', ''), I.x, I.z + I.r + 4, 'middle'])),
  ['Senja', STATIONS.at(-1).x + 1, STATIONS.at(-1).z - 8.6, 'middle'],
];

/** Letak pulau dan relnya sama dengan yang ada di peta. */
function PetaRute({ caps, lanjut, onBuka }) {
  return (
    <svg viewBox="-59 -19 82 61" className="w-full" role="group" aria-label="Peta perjalanan">
      {DARATAN.map((D) => (
        <circle key={D.id} cx={D.x} cy={D.z} r={D.r} fill={D.color} fillOpacity={caps[D.id] ? 0.55 : 0.12} stroke="#8a6a4a" strokeWidth="0.35" strokeDasharray={caps[D.id] ? undefined : '1 0.9'} />
      ))}
      <path d={REL} fill="none" stroke="#8a6a4a" strokeWidth="0.7" strokeDasharray="1.6 1" />
      {NAMA_PETA.map(([teks, x, z, jangkar]) => (
        <text key={teks} x={x} y={z} fontSize="3.7" textAnchor={jangkar} fill="#3a2a20" fontWeight="600" style={SERIF}>
          {teks}
        </text>
      ))}
      {STATIONS.map((S) => {
        const H = HALAMAN.find((q) => q.id === S.id);
        const ada = Boolean(caps[S.id]);
        return (
          <g key={S.id} onClick={() => onBuka(S.id)} className="cursor-pointer">
            <title>{`${H.nama}, ${ada ? 'sudah disinggahi' : 'belum disinggahi'}`}</title>
            <circle cx={S.x} cy={S.z} r="4" fill="transparent" />
            {lanjut === S.id && <circle cx={S.x} cy={S.z} r="3" fill="none" stroke="#a3483a" strokeWidth="0.5" />}
            <circle cx={S.x} cy={S.z} r="1.8" fill={ada ? '#a3483a' : '#fbf3df'} stroke="#a3483a" strokeWidth="0.6" />
          </g>
        );
      })}
    </svg>
  );
}

export function Perjalanan({ onBuka, onNaik, onLihat }) {
  const caps = useCaps();
  const N = berikutnya(caps);
  const n = jumlahSinggah(caps);
  return (
    <Muka
      kiri={
        <>
          <Judul>Singgahi enam pulau</Judul>
          <p className="mt-1 text-sm">{n === PULAU.length ? 'Semua pulau sudah kamu singgahi.' : 'Tiap pulau menyimpan satu cap dan satu kisah.'}</p>
          <div className="mt-3">
            <PetaRute caps={caps} lanjut={N?.id} onBuka={onBuka} />
          </div>
        </>
      }
      kanan={
        <>
          <section>
            <Sub>Berikutnya</Sub>
            {N ? (
              <>
                <p className="mt-1 text-base font-semibold leading-snug">{N.judul}</p>
                <p className="mt-0.5 text-sm opacity-80">{N.teks}</p>
                <button type="button" className={`${tombol} mt-3`} onClick={() => onNaik(N.id)}>
                  <i className="ri-train-line" aria-hidden="true" />
                  {N.id === 'kota' ? 'Naik kereta ke kota' : `Naik kereta ke ${HALAMAN.find((H) => H.id === N.id).nama}`}
                </button>
              </>
            ) : (
              <p className="mt-1 text-sm">Bukumu lengkap. Semua pulau, semua kisah, dan malam lenteranya sudah kamu lewati.</p>
            )}
          </section>
          <LembarDiBuku onLihat={onLihat} />
          <KarcisDiBuku />
          <p className="text-xs opacity-80">Tersimpan di perangkat ini saja. Karya penggemar.</p>
        </>
      }
    />
  );
}

// ------------------------------------------------------------ halaman tempat

function Temuan({ H }) {
  const read = useSyncExternalStore(subscribeKisahRead, getKisahRead);
  if (!H.temuan.length) return null;
  return (
    <section>
      <Sub>{H.id === 'kota' ? 'Kota di Jalan Tur' : 'Panggung dan tanggalnya'}</Sub>
      <p className="text-sm opacity-80">
        {jumlahTemuan(H.id, read)} dari {H.temuan.length} ditemukan.
      </p>
      <ul className="mt-2 space-y-2 text-sm leading-snug">
        {H.temuan.map((t) =>
          read.has(t.id) ? (
            <li key={t.id}>
              <b className="block text-base leading-tight">{t.nama}</b>
              {[t.tanggal, t.tempat].filter(Boolean).join(', ')}
            </li>
          ) : (
            <li key={t.id} className="italic opacity-75">
              {t.petunjuk}
            </li>
          ),
        )}
      </ul>
    </section>
  );
}

export function Tempat({ id, onNaik, onLihat }) {
  const caps = useCaps();
  const H = HALAMAN.find((q) => q.id === id);
  const at = caps[id];
  return (
    <Muka
      kiri={
        <>
          <Judul>{H.nama}</Judul>
          <p className="mt-1 text-sm">{at ? `Disinggahi ${tgl(at)}` : 'Belum disinggahi'}</p>
          <div className="mt-5 flex justify-center">
            {at ? (
              <div role="img" aria-label={`Cap ${H.cap.name}, ${H.cap.years}`}>
                <CapSvg cap={H.cap} size={210} tilt={miring(id)} />
              </div>
            ) : (
              <div className="flex h-[190px] w-[190px] items-center justify-center rounded-full border-2 border-dashed border-[#3a2a20]/30 px-8 text-center text-sm">
                Capnya tercetak di sini saat kamu tiba
              </div>
            )}
          </div>
          {!at && (
            <div className="mt-5 flex justify-center">
              <button type="button" className={tombol} onClick={() => onNaik(id)}>
                <i className="ri-train-line" aria-hidden="true" />
                Naik kereta ke sana
              </button>
            </div>
          )}
          <FotoStasiun id={id} onLihat={onLihat} />
        </>
      }
      kanan={
        <>
          {H.cerita ? (
            <section>
              <Sub>Kisahnya</Sub>
              <div className="mt-1">
                <CeritaDiBuku C={H.cerita} />
              </div>
            </section>
          ) : (
            <PenutupDiBuku />
          )}
          <Temuan H={H} />
          {id === 'senja' && <KartuKenangan />}
        </>
      }
    />
  );
}
