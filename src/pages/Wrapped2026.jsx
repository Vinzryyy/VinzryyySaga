/**
 * Eli 2026 Wrapped (/wrapped-2026): setahun Eli sebagai cerita 3D layar penuh.
 *
 * Angkanya dihitung saat halaman dibuka, dari log show, jadwal, dan Rekap Live
 * (lib/wrapped2026.js). Yang menggambar ada di components/wrapped/mesin.js.
 * File ini memuat datanya, menyalakan dan mematikan mesinnya, dan memasang
 * tombol musik, jeda, dan tutup. Musiknya (components/wrapped/musik.js) milik
 * halaman ini, supaya tetap jalan waktu mesinnya dinyalakan ulang.
 *
 * Layarnya lewat portal ke <body>: PageEntrance memberi transform ke isi
 * halaman, dan itu membuat position: fixed mengikuti pembungkusnya.
 */

import React, { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import Seo from '../components/Seo';
import { useMotionOff } from '../components/ui/MotionToggle';
import { GAMBAR } from '../components/wrapped/gambar';
import { buatMusik } from '../components/wrapped/musik';
import '../components/wrapped/wrapped.css';
import { LIVE_2026, LIVE_SAMPAI, LIVE_SUMBER, OBROLAN, SHOW_CADANGAN } from '../data/wrapped2026';
import { loadLiveRecaps } from '../hooks/useLiveRecaps';
import { setMotionOff } from '../lib/motionPref';
import { PAGES } from '../lib/pageMeta';
import { loadSchedule } from '../lib/scheduleSource';
import { dataWrapped } from '../lib/wrapped2026';
import { rememberWelcome } from '../lib/wrappedInvite';

/** Jadwal dan Rekap Live hanya menambah log show, jadi keduanya tidak boleh menahan halaman. */
const SABAR = 5000;
const palingLama = (janji) => Promise.race([janji, new Promise((beres) => setTimeout(beres, SABAR, null))]).catch(() => null);

const muatLog = async () => {
  const r = await fetch('/data/eli-show-log.json', { cache: 'no-cache' });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return r.json();
};

const muatSemua = async () => {
  const [mesin, log, jadwal, recaps] = await Promise.all([
    import('../components/wrapped/mesin'),
    muatLog(),
    palingLama(loadSchedule()),
    palingLama(loadLiveRecaps()),
  ]);
  const data = dataWrapped({
    log,
    events: jadwal?.events,
    recaps,
    daftarLive: LIVE_2026,
    liveSampai: LIVE_SAMPAI,
    liveSumber: LIVE_SUMBER,
    cadangan: SHOW_CADANGAN,
    obrolan: OBROLAN,
  });
  return { bukaWrapped: mesin.bukaWrapped, data };
};

/** Layar pembuka situs atau tirai kelopaknya menutup sekitar satu detik pertama. Pembukaan Wrapped mulai sesudahnya. */
const TIRAI = 1000;

/** Kartu grafis yang dilepas browser dua kali dalam semenit: jangan dicoba lagi, pakai versi tanpa 3D. */
const SEMENIT = 60_000;

const Wrapped2026 = () => {
  const akar = useRef(null);
  const babak = useRef(0); // bagian yang sedang dilihat, supaya mesin yang dinyalakan ulang tidak kembali ke awal
  const hilang = useRef(0);
  const [isi, setIsi] = useState(null);
  const [gagal, setGagal] = useState(false);
  const [mulai, setMulai] = useState({ ke: 0, rata: false });
  const { key, state } = useLocation();
  const [mulaiPada] = useState(() => performance.now() + (state?.dive ? 0 : TIRAI)); // yang menyelam dari beranda tidak lewat tirai
  const [musik] = useState(buatMusik);
  const menyala = useSyncExternalStore(musik.dengar, () => musik.menyala);
  const diam = useMotionOff();
  const [sistemDiam] = useState(() => !diam && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const navigate = useNavigate();

  useEffect(() => {
    let batal = false;
    muatSemua().then(
      (x) => !batal && setIsi(x),
      () => !batal && setGagal(true),
    );
    return () => { batal = true; };
  }, []);

  useEffect(() => () => musik.tutup(), [musik]);

  // yang sudah ke sini tidak perlu diajak lagi waktu membuka beranda
  useEffect(rememberWelcome, []);

  // Halaman di belakangnya kosong; jangan ikut tergulir.
  useEffect(() => {
    const { style } = document.documentElement;
    const semula = style.overflow;
    style.overflow = 'hidden';
    return () => { style.overflow = semula; };
  }, []);

  // `diam` ikut di sini karena mesinnya membaca "kurangi gerak" sekali, waktu dinyalakan.
  useEffect(() => {
    if (!isi) return undefined;
    const ulang = () => {
      const kini = Date.now();
      const rata = kini - hilang.current < SEMENIT;
      hilang.current = kini;
      setMulai((m) => ({ ke: m.ke + 1, rata: m.rata || rata }));
    };
    const mesin = isi.bukaWrapped(akar.current, {
      data: isi.data,
      gambar: GAMBAR,
      suara: musik,
      mulaiDari: babak.current,
      mulaiPada,
      rata: mulai.rata,
      // di latar belakang kartu grafisnya belum bisa diminta lagi: tunggu halamannya dilihat
      saatHilang: () => (document.hidden ? document.addEventListener('visibilitychange', ulang, { once: true }) : ulang()),
      saatGagal: () => setMulai((m) => ({ ke: m.ke + 1, rata: true })),
    });
    return () => {
      document.removeEventListener('visibilitychange', ulang);
      babak.current = mesin.babak;
      mesin.berhenti();
    };
  }, [isi, mulai, diam, mulaiPada, musik]);

  const tutup = () => (key === 'default' ? navigate('/rekap-2026') : navigate(-1));
  const labelJeda = diam ? 'Putar animasi' : 'Jeda animasi';
  const labelMusik = menyala ? 'Matikan musik' : 'Nyalakan musik';

  return (
    <>
      <Seo {...PAGES.wrapped2026} />
      {createPortal(
        <main ref={akar} className="wrapped" data-no-petals data-lenis-prevent>
          <Link to="/" className="atas" aria-label="Armeniaca, ke beranda">
            <img src={GAMBAR.logo} width="760" height="289" alt="" />
          </Link>
          <div className="kanan">
            {musik.bisa && !gagal && (
              <button type="button" className="bulatan" aria-label={labelMusik} title={labelMusik} onClick={menyala ? musik.matikan : musik.nyalakan}>
                <i className={menyala ? 'ri-volume-up-line' : 'ri-volume-mute-line'} aria-hidden="true" />
              </button>
            )}
            {!sistemDiam && (
              <button type="button" className="bulatan" aria-label={labelJeda} title={labelJeda} onClick={() => setMotionOff(!diam)}>
                <i className={diam ? 'ri-play-circle-line' : 'ri-pause-circle-line'} aria-hidden="true" />
              </button>
            )}
            <button type="button" className="bulatan" aria-label="Tutup Wrapped" title="Tutup Wrapped" onClick={tutup}>
              <i className="ri-close-line" aria-hidden="true" />
            </button>
          </div>
          {gagal ? (
            <div className="gagal" role="alert">
              <p>Datanya gagal dimuat. Periksa koneksi internetmu, lalu coba lagi.</p>
              <button type="button" className="tombol" onClick={() => window.location.reload()}>Coba lagi</button>
            </div>
          ) : (
            <p className="tunggu" role="status">Airnya disiapkan dulu…</p>
          )}
        </main>,
        document.body,
      )}
    </>
  );
};

export default Wrapped2026;
