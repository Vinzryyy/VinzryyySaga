/**
 * ArmeniacaTown: Rumah Dua Tetangga, ruangan kedua cerita Tas Pos. Pengunjung
 * mengambil lem di laci tengah; siang terik dan malam keduanya ada di sini.
 */
import React, { useCallback, useEffect, useState, useSyncExternalStore } from 'react';
import { PAGES } from '../lib/pageMeta';
import { playSfx } from '../lib/townSfx';
import { townHour } from '../components/taman/peta/dayClock';
import HalamanRuang from '../components/taman/cerita/HalamanRuang';
import LihatDekat from '../components/taman/cerita/LihatDekat';
import RumahTetanggaScene from '../components/taman/cerita/RumahTetanggaScene';
import { bunyiRumah, kukuk } from '../components/taman/cerita/bunyiRumah';
import { fotoKecil, tutupLem } from '../components/taman/cerita/gambarTetangga';
import { adaDiDalam } from '../components/taman/cerita/hadir';
import { BENDA_TETANGGA } from '../components/taman/cerita/naskah';
import { EYE, MASUK } from '../components/taman/cerita/rumahTetangga';
import { adeganWarga, ambilLem, bukaAdegan, getTas, kataSesudah, subscribeTas, tetanggaDiRumah } from '../components/taman/cerita/tasPos';

const SAPA = { 'kampung-obrol-a': 'Sapa yang bercerita', 'kampung-obrol-b': 'Sapa yang mendengar' };
const BIASA = { 'kampung-obrol-a': 'Terus ayamnya masuk ke rumah, duduk, kayak yang punya.', 'kampung-obrol-b': 'Cerita ayam itu sudah tiga kali. Tetap lucu.' };
const DEKAT = {
  foto: { buat: fotoKecil, alt: 'Foto dua anak kecil di bangku kampung' },
  laci: { buat: tutupLem, alt: 'Tutup lem bertuliskan PUNYA KITA', bulat: true },
};
const ajak = (id) => SAPA[id] ?? BENDA_TETANGGA[id].ajak;
const tuntas = (id) => id === 'sebelah' && playSfx('chime');

export default function TamanRumahTetanggaPage() {
  // Jam dan penghuni saat masuk tidak berganti selama kamu di dalam.
  const [jam] = useState(townHour);
  const [dihuni] = useState(() => adaDiDalam('tetangga') ?? tetanggaDiRumah(jam));
  const tas = useSyncExternalStore(subscribeTas, getTas);
  const [dekat, setDekat] = useState(null); // benda yang dilihat dari dekat
  const tutup = useCallback(() => setDekat(null), []);
  const malam = jam < 5.6 || jam >= 18.4;
  useEffect(() => bunyiRumah(malam, 3), [malam]);

  const lihat = useCallback((id) => {
    if (SAPA[id]) {
      const a = adeganWarga(id);
      if (!a) return kataSesudah(id)[0] ?? BIASA[id];
      bukaAdegan(a, id);
      return null;
    }
    const B = BENDA_TETANGGA[id];
    playSfx(id === 'foto' ? 'paperSlide' : 'tap');
    if (id === 'kiri') kukuk();
    if (id === 'laci') {
      if (getTas().lem === 'dibawa') return B.kosong;
      if (ambilLem()) playSfx('chime');
    }
    if (!DEKAT[id]) return B.kata;
    // Laci ditarik dulu, baru isinya dilihat dari dekat.
    if (id === 'laci') setTimeout(() => setDekat(id), 750);
    else setDekat(id);
    return null;
  }, []);

  let tugas = null;
  if (tas.lem === 'dicari') tugas = 'Cari lem di laci tengah.';
  else if (tas.lem === 'dibawa') tugas = dihuni ? 'Lemnya ketemu. Berikan ke mereka berdua.' : 'Lemnya ketemu. Mereka menunggu di bangku kampung.';
  return (
    <HalamanRuang
      seo={PAGES.townRumahTetangga}
      latar="#f6e6c8"
      stand={MASUK}
      eye={EYE}
      Scene={RumahTetanggaScene}
      sceneProps={{ jam, dihuni, lem: tas.lem !== 'dibawa' }}
      lihat={lihat}
      ajak={ajak}
      tugas={tugas}
      onTuntas={tuntas}
      panel={dekat && <LihatDekat {...DEKAT[dekat]} kata={BENDA_TETANGGA[dekat].kata} onClose={tutup} />}
    />
  );
}
