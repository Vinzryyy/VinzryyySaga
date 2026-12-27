/** Catatan jelajah di Buku Perjalanan: yang sudah ketemu, dan kabar tentang sisanya. */
import React, { useSyncExternalStore } from 'react';
import { KEJUTAN, TEMPAT, aktif, getJelajah, subscribeJelajah } from './jelajah';
import BungaKelopak from '../../kit/BungaKelopak';
import { RUANG_KELOPAK, getKelopak, jumlahKelopak, subscribeKelopak, totalKelopak } from '../../kit/kelopakRuang';
import { JUDUL_BANDUNG, KISAH_BANDUNG, getKisah, jumlahLembar, subscribeKisah, tamat } from '../linimasa/kisahBandung';
import { BAGIAN, JUDUL_MUTER, getMuter, muterLengkap, subscribeMuter } from '../linimasa/muter';
import { SINGGAH, getSinggah, subscribeSinggah } from '../linimasa/singgah';
import { linimasaActive } from '../linimasa/layout';
import { TITIPAN, getTitipan, subscribeTitipan } from './titipan';

export default function CatatanJelajah() {
  const { ketemu } = useSyncExternalStore(subscribeJelajah, getJelajah);
  const titip = useSyncExternalStore(subscribeTitipan, getTitipan);
  const kelopak = useSyncExternalStore(subscribeKelopak, getKelopak);
  const kisah = useSyncExternalStore(subscribeKisah, getKisah);
  const muter = useSyncExternalStore(subscribeMuter, getMuter);
  const singgah = useSyncExternalStore(subscribeSinggah, getSinggah);
  const adaTitipan = TITIPAN.filter((t) => titip[t.id]);
  const tempat = TEMPAT.filter(aktif);
  const judul = 'text-lg font-semibold';
  const huruf = { fontFamily: '"Fraunces Variable", Georgia, serif' };
  return (
    <section className="relative">
      <h3 className={judul} style={huruf}>
        Tempat yang sudah didatangi
      </h3>
      <p className="mt-2 text-sm leading-relaxed">
        {tempat.map((t, i) => (
          <React.Fragment key={t.id}>
            {i > 0 && ', '}
            <span className={ketemu.has(t.id) ? 'font-semibold' : 'opacity-60'}>{t.nama}</span>
          </React.Fragment>
        ))}
        . <span className="opacity-70">{tempat.filter((t) => ketemu.has(t.id)).length} dari {tempat.length}.</span>
      </p>
      <h3 className={`${judul} mt-5`} style={huruf}>
        Kelopak tersembunyi
      </h3>
      <ul className="mt-3 grid gap-3 text-sm leading-snug sm:grid-cols-2">
        {Object.entries(RUANG_KELOPAK).map(([id, R]) => {
          const n = jumlahKelopak(id, kelopak);
          return (
            <li key={id} className="flex items-center gap-3">
              <BungaKelopak ruang={id} ada={kelopak} garis="#7a5138" className="h-14 w-14 shrink-0" />
              <span>
                <b className="block">{n === totalKelopak(id) ? R.bunga : R.nama}</b>
                {n === totalKelopak(id) ? `Mekar di ${R.nama}` : `${n} dari ${totalKelopak(id)} kelopak`}
              </span>
            </li>
          );
        })}
      </ul>
      {linimasaActive() && (
        <>
          <h3 className={`${judul} mt-5`} style={huruf}>
            {JUDUL_BANDUNG}
          </h3>
          <p className="mt-1 text-sm opacity-75">
            {jumlahLembar(kisah)} dari {KISAH_BANDUNG.length} kisah. Sapa warga yang di atasnya ada lampion kecil.
          </p>
          <ul className="mt-3 grid gap-x-6 gap-y-3 text-sm leading-snug sm:grid-cols-2">
            {KISAH_BANDUNG.map((K) => {
              const n = kisah.bab[K.id] ?? 0;
              return tamat(K.id, kisah) ? (
                <li key={K.id}>
                  <b className="block text-base" style={huruf}>
                    {K.judul}
                  </b>
                  {K.lembar}
                  {K.sumber && <span className="mt-1 block text-xs opacity-70">{K.sumber}</span>}
                </li>
              ) : (
                <li key={K.id} className="italic opacity-75">
                  {K.petunjuk}
                  {n > 0 && ` Baru ${n} dari ${K.bagian.length} bagian.`}
                </li>
              );
            })}
          </ul>
          <h3 className={`${judul} mt-5`} style={huruf}>
            Tempat singgah
          </h3>
          <p className="mt-1 text-sm opacity-75">
            {singgah.length} dari {SINGGAH.length} kenangan Eli di Bandung, dari ceritanya sendiri di live.
          </p>
          <ul className="mt-3 grid gap-x-6 gap-y-3 text-sm leading-snug sm:grid-cols-2">
            {SINGGAH.map((T) =>
              singgah.includes(T.id) ? (
                <li key={T.id}>
                  <b className="block text-base" style={huruf}>
                    {T.judul}
                  </b>
                  {T.teks}
                  <span className="mt-1 block text-xs opacity-70">{T.sumber}</span>
                </li>
              ) : (
                <li key={T.id} className="italic opacity-75">
                  {T.petunjuk}
                </li>
              ),
            )}
          </ul>
          <h3 className={`${judul} mt-5`} style={huruf}>
            {JUDUL_MUTER}
          </h3>
          <p className="mt-1 text-sm opacity-75">
            {muter.nama
              ? `Rutenya lengkap. Halte terakhirnya bernama ${muter.nama}.`
              : muterLengkap(muter)
                ? 'Semua cerita terkumpul. Halte di pantai barat menunggu namanya.'
                : `${muter.ada.length} dari ${BAGIAN.length} cerita tentang kenapa tempat-tempat di Pulau Bandung ada.`}
          </p>
          <ul className="mt-3 grid gap-x-6 gap-y-3 text-sm leading-snug sm:grid-cols-2">
            {BAGIAN.map((B) =>
              muter.ada.includes(B.id) ? (
                <li key={B.id}>
                  <b className="block text-base" style={huruf}>
                    {B.judul}
                  </b>
                  {B.lembar}
                </li>
              ) : (
                <li key={B.id} className="italic opacity-75">
                  {B.petunjuk}
                </li>
              ),
            )}
          </ul>
        </>
      )}
      {adaTitipan.length > 0 && (
        <>
          <h3 className={`${judul} mt-5`} style={huruf}>
            Titipan
          </h3>
          <ul className="mt-2 space-y-1.5 text-sm leading-snug">
            {adaTitipan.map((t) => (
              <li key={t.id}>
                <b>{t.nama}.</b> {titip[t.id] === 'selesai' ? 'Sudah sampai.' : titip[t.id] === 'dicari' ? t.cari.petunjuk : `Antar ke ${t.keNama}. ${t.kapan}`}
              </li>
            ))}
          </ul>
        </>
      )}
      <h3 className={`${judul} mt-5`} style={huruf}>
        Kabar dari warga
      </h3>
      <ul className="mt-2 space-y-1.5 text-sm leading-snug">
        {KEJUTAN.map((k) => (
          <li key={k.id} className={ketemu.has(k.id) ? '' : 'italic opacity-75'}>
            {ketemu.has(k.id) ? (
              <>
                <b>{k.nama}.</b> {k.kata}
              </>
            ) : (
              k.kabar
            )}
          </li>
        ))}
      </ul>
      <p className="mt-5 text-xs opacity-70">Warga kota tokoh rekaan. Suara: elevenlabs.io</p>
    </section>
  );
}
