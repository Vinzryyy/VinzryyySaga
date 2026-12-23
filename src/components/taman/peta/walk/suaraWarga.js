/**
 * Suara warga: rekaman per kalimat (public/suara-warga, daftar di
 * data/suaraWarga.json). Kalimat yang belum punya rekaman cukup teks.
 */
import { readEnabled, readVolume, writeDuckFactor } from '../../../../lib/townAudioBus';
import DAFTAR from '../../../../data/suaraWarga.json';

/** Kunci tetap untuk (warga, kalimat); dipakai juga oleh scripts/suara-warga.mjs. */
export function kunciSuara(id, kalimat) {
  let h = 5381;
  const s = `${id}|${kalimat}`;
  for (let i = 0; i < s.length; i++) h = (Math.imul(h, 33) ^ s.charCodeAt(i)) >>> 0;
  return `${id}-${h.toString(36)}`;
}

let kini = null;
export function diam() {
  if (!kini) return;
  kini.pause();
  kini = null;
  writeDuckFactor(1);
}
export function ucapkan(id, kalimat) {
  diam();
  const k = kunciSuara(id, kalimat);
  if (!DAFTAR.includes(k) || !readEnabled() || readVolume() === 0) return;
  const a = new Audio(`/suara-warga/${k}.mp3`);
  a.volume = Math.min(1, 0.35 + readVolume());
  kini = a;
  writeDuckFactor(0.35);
  const usai = () => {
    if (kini === a) diam();
  };
  a.onended = usai;
  a.onerror = usai;
  a.play().catch(usai);
}
