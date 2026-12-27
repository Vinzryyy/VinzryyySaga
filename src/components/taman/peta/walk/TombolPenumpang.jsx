/** Tombol selama duduk di Kereta Kenangan: pindah pandangan, dan berhenti di mana saja. Turunnya lewat E. */
import { useSyncExternalStore } from 'react';
import { PANDANGAN, getTumpang, subscribeTumpang } from '../linimasa/kabin';
import { pill } from './hudStyle';

export default function TombolPenumpang({ bus, isMobile }) {
  const { duduk, jalan, henti, pandangan } = useSyncExternalStore(subscribeTumpang, getTumpang);
  if (!duduk) return null;
  const kelas = `${pill} flex items-center gap-2 ${isMobile ? 'h-11 px-4 text-[13px]' : 'h-10 px-4 text-sm'}`;
  const huruf = (h) => !isMobile && <span className="rounded bg-white/15 px-1.5 text-xs leading-5">{h}</span>;
  return (
    <div className={`absolute z-20 flex flex-col items-end gap-2 ${isMobile ? 'bottom-[92px] right-4' : 'bottom-28 right-6'}`}>
      <button type="button" className={kelas} onClick={() => bus.penumpang?.('pandangan')} aria-keyshortcuts="C" title="Ganti kamera (C)">
        <i className="ri-eye-line text-base" />
        <span>Kamera: {PANDANGAN.find((q) => q.id === pandangan).nama}</span>
        {huruf('C')}
      </button>
      {jalan && (
        <button type="button" className={kelas} onClick={() => bus.penumpang?.('henti')} aria-keyshortcuts="R" title={henti ? 'Jalan lagi (R)' : 'Berhenti di sini (R)'}>
          <i className={`${henti ? 'ri-play-fill' : 'ri-pause-fill'} text-base`} />
          <span>{henti ? 'Jalan lagi' : 'Berhenti'}</span>
          {huruf('R')}
        </button>
      )}
    </div>
  );
}
