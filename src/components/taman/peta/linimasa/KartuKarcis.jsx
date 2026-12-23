/** Karcis Kenangan: di layar saat kondektur melubanginya, dan di buku cap. */
import { useSyncExternalStore } from 'react';
import { useAdaTeks } from './adaTeks';
import { BAB, getKarcis, penuh, subscribeKarcis } from './karcis';

const CSS = `
@keyframes karcis-naik{from{opacity:0;transform:translateY(14px) rotate(-1.5deg)}to{opacity:1;transform:rotate(-1.5deg)}}
@keyframes karcis-lubang{0%{transform:scale(1.9);opacity:0}45%{opacity:1}100%{transform:scale(1)}}
.karcis-naik{animation:karcis-naik .45s ease-out both}
.karcis-baru{animation:karcis-lubang .4s ease-out both}
@media (prefers-reduced-motion:reduce){.karcis-naik,.karcis-baru{animation:none}}`;

export function Karcis({ latar = '#231c22' }) {
  const { lubang, baru } = useSyncExternalStore(subscribeKarcis, getKarcis);
  return (
    <div className="rounded-md bg-[#f2dfb2] px-4 py-3 text-[#3a2418] shadow-lg" role="img" aria-label={`Karcis Kenangan, ${lubang.length} dari ${BAB.length} bab sudah dilubangi`}>
      <style>{CSS}</style>
      <div className="flex items-baseline justify-between gap-4 border-b border-dashed border-[#3a2418]/40 pb-1.5">
        <b className="font-header text-base leading-tight">Karcis Kenangan</b>
        <span className="text-xs">Sekali jalan</span>
      </div>
      <ol className="mt-2.5 grid grid-cols-6 gap-1 text-center text-[10.5px] leading-tight">
        {BAB.map((b) => {
          const ada = lubang.includes(b.id);
          return (
            <li key={b.id}>
              <span
                className={`mx-auto mb-1 block h-4 w-4 rounded-full ${ada ? '' : 'border border-dashed border-[#3a2418]/50'} ${ada && b.id === baru ? 'karcis-baru' : ''}`}
                style={ada ? { background: latar, boxShadow: 'inset 0 1.5px 2px rgba(0,0,0,.55)' } : undefined}
              />
              {b.nama.split(' ')[0]}
            </li>
          );
        })}
      </ol>
    </div>
  );
}

/** Di layar: muncul bersama kondektur, di kanan, tidak menutupi wajahnya. */
export function KarcisDisodorkan({ isMobile }) {
  const { sodor } = useSyncExternalStore(subscribeKarcis, getKarcis);
  const teks = useAdaTeks();
  if (!sodor || teks) return null;
  return (
    <div className={`karcis-naik pointer-events-none absolute z-30 ${isMobile ? 'right-3 top-[70px] w-[290px] portrait:top-[150px]' : 'top-[150px] right-8 w-[370px]'}`}>
      <Karcis />
    </div>
  );
}

export function KarcisDiBuku() {
  const { lubang } = useSyncExternalStore(subscribeKarcis, getKarcis);
  return (
    <section className="mt-6">
      <h3 className="text-lg font-semibold" style={{ fontFamily: '"Fraunces Variable", Georgia, serif' }}>
        Karcismu
      </h3>
      <p className="mb-2 text-sm opacity-75">
        {penuh() ? 'Penuh. Disimpan saja, buat kenang-kenangan.' : lubang.length ? 'Kondektur melubanginya sekali di tiap bab.' : 'Naik kereta ke pulau mana saja untuk lubang pertamamu.'}
      </p>
      <Karcis latar="#8c7650" />
    </section>
  );
}
