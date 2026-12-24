/** Ada kalimat jejak (cerita pulau mana pun) yang sedang tampil di layar? */
import { useSyncExternalStore } from 'react';
import { CERITA_PULAU } from './ceritaPulau';

const langganan = (fn) => {
  const lepas = CERITA_PULAU.map((C) => C.langganan(fn));
  return () => lepas.forEach((f) => f());
};
const ada = () => CERITA_PULAU.some((C) => Boolean(C.baca().teks));

/** Di HP, kartu cap dan balon Arme menunggu sampai kalimatnya selesai dibaca. */
export const useAdaTeks = () => useSyncExternalStore(langganan, ada);
