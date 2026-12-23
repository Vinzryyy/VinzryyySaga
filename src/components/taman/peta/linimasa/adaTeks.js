/** Ada kalimat jejak (Bandung, Tunas, Sorot) yang sedang tampil di layar? */
import { useSyncExternalStore } from 'react';
import { getJejak, subscribeJejak } from './jejak';
import { getSorot, subscribeSorot } from './jejakSorot';
import { getTunas, subscribeTunas } from './jejakTunas';

const langganan = (fn) => {
  const lepas = [subscribeJejak(fn), subscribeTunas(fn), subscribeSorot(fn)];
  return () => lepas.forEach((f) => f());
};
const ada = () => Boolean(getJejak().teks || getTunas().teks || getSorot().teks);

/** Di HP, kartu cap dan balon Arme menunggu sampai kalimatnya selesai dibaca. */
export const useAdaTeks = () => useSyncExternalStore(langganan, ada);
