/**
 * ArmeniacaTown: Dapur Selai, ruangan ketiga cerita Tas Pos. Pengunjung
 * mengaduk satu panci selai, membaca suratnya, lalu menulis label stoplesnya.
 */
import React, { useCallback, useEffect, useState, useSyncExternalStore } from 'react';
import { PAGES } from '../lib/pageMeta';
import { playSfx } from '../lib/townSfx';
import { townHour } from '../components/taman/peta/dayClock';
import DapurSelaiScene from '../components/taman/cerita/DapurSelaiScene';
import HalamanRuang from '../components/taman/cerita/HalamanRuang';
import LihatDekat from '../components/taman/cerita/LihatDekat';
import { bunyiRumah } from '../components/taman/cerita/bunyiRumah';
import { EYE, MASUK } from '../components/taman/cerita/dapurSelai';
import { halamanResep, stoplesDekat } from '../components/taman/cerita/gambarSelai';
import { adaDiDalam } from '../components/taman/cerita/hadir';
import { BENDA_DAPUR } from '../components/taman/cerita/naskah';
import { adeganWarga, bukaAdegan, getTas, kataSesudah, penjualDiRumah, sampaikah, subscribeTas } from '../components/taman/cerita/tasPos';

const DEKAT = {
  resep: { buat: () => halamanResep(), alt: 'Buku resep yang isinya hanya satu kata: Tunggu.' },
  stoples: { buat: () => stoplesDekat(getTas().label), alt: 'Stoples selai dengan label cuaca' },
};
const ajak = (id) => (id === 'jual-selai' ? 'Sapa penjual selai' : BENDA_DAPUR[id].ajak);
const tuntas = (id) => id === 'selai' && playSfx('chime');

export default function TamanDapurSelaiPage() {
  const [jam] = useState(townHour);
  // Selama selainya belum dimasak, penjualnya pasti menunggu di sini.
  const [dihuni] = useState(() => getTas().selai === 'dibawa' || (adaDiDalam('dapur') ?? penjualDiRumah(jam)));
  const tas = useSyncExternalStore(subscribeTas, getTas);
  const [dekat, setDekat] = useState(null);
  const tutup = useCallback(() => setDekat(null), []);
  const malam = jam < 5.6 || jam >= 18.4;
  useEffect(() => bunyiRumah(malam, null), [malam]);

  const lihat = useCallback((id) => {
    if (id === 'jual-selai') {
      const a = adeganWarga(id, true);
      if (!a) return kataSesudah(id)[0] ?? 'Resepnya cuma dua: aprikot yang matang, dan sabar.';
      bukaAdegan(a, id);
      return null;
    }
    playSfx(DEKAT[id] ? 'paperSlide' : 'tap');
    if (DEKAT[id]) {
      setDekat(id);
      return null;
    }
    const B = BENDA_DAPUR[id];
    return (sampaikah('selai') && B.sesudah) || B.kata;
  }, []);

  return (
    <HalamanRuang
      seo={PAGES.townDapurSelai}
      latar="#f8e8c6"
      stand={MASUK}
      eye={EYE}
      Scene={DapurSelaiScene}
      sceneProps={{ jam, dihuni, label: tas.label }}
      lihat={lihat}
      ajak={ajak}
      tugas={tas.selai === 'dibawa' ? 'Bantu penjual selai memasak satu panci.' : null}
      onTuntas={tuntas}
      panel={dekat && <LihatDekat {...DEKAT[dekat]} kata={BENDA_DAPUR[dekat].kata} onClose={tutup} />}
    />
  );
}
