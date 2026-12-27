/**
 * ArmeniacaTown: Rumah Nenek, ruangan pertama cerita Tas Pos. Pengunjung
 * mencari kacamata; malam hari neneknya ada di sini. Cerita di
 * components/taman/cerita/ (naskah.js, tasPos.js).
 */
import React, { useCallback, useEffect, useState, useSyncExternalStore } from 'react';
import { PAGES } from '../lib/pageMeta';
import { playSfx } from '../lib/townSfx';
import { townHour } from '../components/taman/peta/dayClock';
import HalamanRuang from '../components/taman/cerita/HalamanRuang';
import RumahNenekScene from '../components/taman/cerita/RumahNenekScene';
import { bunyiRumah, siaranRadio } from '../components/taman/cerita/bunyiRumah';
import GaleriGambar from '../components/taman/cerita/GaleriGambar';
import { EYE, GAMBAR, MASUK } from '../components/taman/cerita/rumahNenek';
import { BENDA_NENEK } from '../components/taman/cerita/naskah';
import { adeganWarga, ambilKacamata, bukaAdegan, getTas, kataSesudah, nenekDiRumah, subscribeTas } from '../components/taman/cerita/tasPos';

const BUNYI = { gambar: 'paperSlide' };
const ajak = (id) => (id === 'nenek' ? 'Sapa Nenek' : BENDA_NENEK[id].ajak);
const tuntas = (id) => id === 'bangku' && playSfx('chime');

export default function TamanRumahNenekPage() {
  // Jam saat masuk: cahaya dan nenek tidak berganti selama kamu di dalam.
  const [jam] = useState(townHour);
  const nenek = nenekDiRumah(jam);
  const tas = useSyncExternalStore(subscribeTas, getTas);
  const sampai = tas.sampai.includes('bangku');
  const [galeri, setGaleri] = useState(null); // nomor gambar yang dilihat dari dekat
  const tutupGaleri = useCallback(() => setGaleri(null), []);
  useEffect(() => bunyiRumah(nenek), [nenek]);

  const lihat = useCallback((id, titik) => {
    if (id === 'nenek') {
      const a = adeganWarga('kota-bangku', true);
      if (!a) return kataSesudah('kota-bangku')[0] ?? 'Duduk dulu. Tehnya sebentar lagi.';
      bukaAdegan(a, 'kota-bangku');
      return null;
    }
    const B = BENDA_NENEK[id];
    const T = getTas();
    const sudah = T.sampai.includes('bangku');
    let teks = sudah && B.sesudah ? B.sesudah : B.kata;
    if (id === 'pot' && !sudah) {
      if (T.kacamata === 'dibawa') teks = B.sesudah;
      else if (T.kacamata === null) teks = B.belum;
      else if (ambilKacamata()) playSfx('chime');
    }
    playSfx(BUNYI[id] ?? 'tap');
    if (id === 'radio') siaranRadio();
    if (id !== 'gambar') return teks;
    // Gambar yang disentuh, atau yang di tengah bila lewat tombol.
    const jarak = ([x, y]) => (titik ? Math.hypot(x - titik.x, y - titik.y) : Math.abs(x + 0.2));
    setGaleri(GAMBAR.reduce((b, g, i) => (jarak(g) < jarak(GAMBAR[b]) ? i : b), 0));
    return null;
  }, []);

  let tugas = null;
  if (tas.kacamata === 'dicari') tugas = 'Cari kacamata Nenek di ruangan ini.';
  else if (tas.kacamata === 'dibawa') tugas = nenek ? 'Kacamatanya ketemu. Berikan ke Nenek.' : 'Kacamatanya ketemu. Nenek menunggu di bangku dekat Gerbang.';
  return (
    <HalamanRuang
      seo={PAGES.townRumahNenek}
      latar="#f3e2c4"
      stand={MASUK}
      eye={EYE}
      Scene={RumahNenekScene}
      sceneProps={{ jam, nenek, kacamata: !sampai && tas.kacamata !== 'dibawa', tehKedua: sampai }}
      lihat={lihat}
      ajak={ajak}
      tugas={tugas}
      onTuntas={tuntas}
      panel={galeri !== null && <GaleriGambar awal={galeri} kata={BENDA_NENEK.gambar.kata} onClose={tutupGaleri} />}
    />
  );
}
