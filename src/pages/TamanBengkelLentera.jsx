/**
 * ArmeniacaTown: Bengkel Lentera, ruangan keempat cerita Tas Pos. Remang saat
 * didatangi; semua lampionnya menyala sesudah surat untuk pembuatnya dibaca.
 */
import React, { useCallback, useEffect, useState, useSyncExternalStore } from 'react';
import { PAGES } from '../lib/pageMeta';
import { playSfx } from '../lib/townSfx';
import { townHour } from '../components/taman/peta/dayClock';
import BengkelLenteraScene from '../components/taman/cerita/BengkelLenteraScene';
import HalamanRuang from '../components/taman/cerita/HalamanRuang';
import { bunyiRumah } from '../components/taman/cerita/bunyiRumah';
import { adaDiDalam } from '../components/taman/cerita/hadir';
import { EYE, MASUK } from '../components/taman/cerita/bengkelLentera';
import { BENDA_BENGKEL } from '../components/taman/cerita/naskah';
import { adeganWarga, bukaAdegan, getTas, kataSesudah, sampaikah, subscribeTas, suratBerikut } from '../components/taman/cerita/tasPos';

const PEMBUAT = 'pembuat-lentera';
const ajak = (id) => (id === PEMBUAT ? 'Sapa pembuat lentera' : BENDA_BENGKEL[id].ajak);
const tuntas = (id) => (id === 'lentera' || id === 'kosong') && playSfx('chime');
const lihat = (id) => {
  if (id === PEMBUAT) {
    const a = adeganWarga(id);
    if (!a) return kataSesudah(id)[0] ?? 'Kalau mau pesan lentera, taruh saja kertasnya di bawah pintu.';
    bukaAdegan(a, id);
    return null;
  }
  playSfx(id === 'kertas' ? 'paperSlide' : 'tap');
  if (id === 'jendela' && getTas().tamat) return 'Kertasnya sudah dilepas. Jalannya kelihatan semua.';
  const B = BENDA_BENGKEL[id];
  return (sampaikah('lentera') && B.sesudah) || B.kata;
};

export default function TamanBengkelLenteraPage() {
  const [jam] = useState(townHour);
  const [ada] = useState(() => adaDiDalam('bengkel') ?? true);
  const tas = useSyncExternalStore(subscribeTas, getTas);
  const malam = jam < 5.6 || jam >= 18.4;
  useEffect(() => bunyiRumah(malam, null), [malam]);
  const lihatBenda = useCallback((id) => lihat(id), []);
  return (
    <HalamanRuang
      seo={PAGES.townBengkelLentera}
      latar="#5a4432"
      stand={MASUK}
      eye={EYE}
      Scene={BengkelLenteraScene}
      sceneProps={{ jam, menyala: tas.warna !== null, terbuka: tas.tamat, ada }}
      lihat={lihatBenda}
      ajak={ajak}
      tugas={tas.lentera === 'dibawa' ? 'Berikan suratnya ke pembuat lentera.' : suratBerikut()?.id === 'kosong' ? 'Tanyakan amplop yang tidak ada tulisannya.' : null}
      onTuntas={tuntas}
    />
  );
}
