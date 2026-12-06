/**
 * Tombol masuk mode jalan (dirender halaman saat mode orbit). Di samping
 * kompas: pojok kiri bawah milik Arme. HP: tombol bulat di atas kompas.
 *
 * Kode mode jalan (pengendali, HUD, peta tabrakan) dimuat terpisah saat
 * pertama dipakai; begitu tombol disorot, difokus atau disentuh,
 * potongannya mulai diambil supaya saat diklik sudah siap.
 */
import { pill } from './hudStyle';

let prefetched = false;
function prefetchWalk() {
  if (prefetched) return;
  prefetched = true;
  import('./PetaWalk');
  import('./PetaWalkHud');
}

export default function WalkStartButton({ onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      onPointerEnter={prefetchWalk}
      onFocus={prefetchWalk}
      onTouchStart={prefetchWalk}
      className={`${pill} absolute z-10 flex items-center justify-center gap-2 bottom-[84px] right-4 w-12 h-12 md:bottom-8 md:right-24 md:w-auto md:h-12 md:px-5 text-sm`}
      title="Turun dan jalan-jalan di kota"
      aria-label="Jalan-jalan"
    >
      <i className="ri-walk-line text-lg md:text-base" />
      <span className="hidden md:inline">Jalan-jalan</span>
    </button>
  );
}
