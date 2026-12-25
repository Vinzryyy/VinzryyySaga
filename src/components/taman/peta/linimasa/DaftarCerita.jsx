/** Cerita sebuah pulau di Buku Perjalanan: sampai mana, dan tombol mengulang dari awal. */
import { useSyncExternalStore } from 'react';
import { pernahTamat } from './ceritaPulau';
import { LENTERA_KISAH, kisahTamat, sudahMalam } from './malamKota';

export function CeritaDiBuku({ C }) {
  const at = useSyncExternalStore(C.langganan, () => C.baca().at);
  const n = at + 1;
  const tamat = n === C.jumlah;
  return (
    <div className="flex items-center gap-4">
      <div className="min-w-0 flex-1">
        <b className="block text-base leading-tight">{C.judul}</b>
        <span className="text-sm opacity-75">
          {tamat ? 'Tamat.' : n > 0 ? `${n} dari ${C.jumlah} perhentian.` : pernahTamat(C.id) ? 'Pernah tamat, siap diulang.' : 'Belum dimulai.'}
        </span>
        <div aria-hidden="true" className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-[#3a2a20]/15">
          <div className="h-full rounded-full bg-[#b0563c]" style={{ width: `${(n / C.jumlah) * 100}%` }} />
        </div>
      </div>
      {n > 0 && (
        <button
          type="button"
          onClick={C.ulang}
          aria-label={`Ulangi ${C.judul} dari awal`}
          className="h-10 shrink-0 rounded-full px-4 text-sm font-semibold ring-1 ring-[#3a2a20]/35 hover:bg-[#3a2a20]/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#3a2a20]"
        >
          Ulangi
        </button>
      )}
    </div>
  );
}

/** Penutupnya di Pohon Terakhir (malamKota.js). */
export function PenutupDiBuku() {
  const n = kisahTamat().length;
  const penuh = n === LENTERA_KISAH.length;
  return (
    <p className="text-sm">
      <b className="block text-base leading-tight">Malam Semua Lentera</b>
      <span className="opacity-75">{penuh ? `Datanglah ke Pohon di tengah kota.${sudahMalam() ? ' Sudah pernah kamu saksikan.' : ''}` : `${n} dari ${LENTERA_KISAH.length} lentera di kota menyala. Tiap kisah yang tamat menyalakan satu.`}</span>
    </p>
  );
}
