/**
 * HP Gyaru Eli (/mini-games/hp-gyaru): halaman iseng, HP lipat berpita macan
 * yang didandani seperti outfit Eli di Jogja, dengan satu permata untuk tiap
 * show teaternya. Di balik tutup baterainya ada purikura yang bisa ditulisi.
 *
 * Yang menggambar ada di components/gyaru/mesin.js. File ini memuat datanya,
 * menyalakan dan mematikan mesinnya, dan memasang tombol jeda dan tutup.
 * Layarnya lewat portal ke <body>, sama seperti Wrapped: PageEntrance memberi
 * transform ke isi halaman, dan itu mengubah position: fixed.
 */

import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import Seo from '../components/Seo';
import '../components/gyaru/gyaru.css';
import { LOGO } from '../components/gyaru/gambar';
import { useMotionOff } from '../components/ui/MotionToggle';
import { dataGyaru } from '../lib/hpGyaru';
import { setMotionOff } from '../lib/motionPref';
import { PAGES } from '../lib/pageMeta';
import { loadSchedule } from '../lib/scheduleSource';

/** Jadwal hanya menambah log show, jadi tidak boleh menahan halaman. */
const SABAR = 4000;
const palingLama = (janji) => Promise.race([janji, new Promise((beres) => setTimeout(beres, SABAR, null))]).catch(() => null);

const muatSemua = async () => {
  const [mesin, log, jadwal] = await Promise.all([
    import('../components/gyaru/mesin'),
    fetch('/data/eli-show-log.json', { cache: 'no-cache' }).then((r) => {
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      return r.json();
    }),
    palingLama(loadSchedule()),
  ]);
  return { bukaGyaru: mesin.bukaGyaru, data: dataGyaru(log, jadwal?.events) };
};

/** Tirai kelopak situs menutup sekitar satu detik pertama; pembukaannya mulai sesudah itu. */
const TIRAI = 1000;
/** Kartu grafis yang dilepas browser dua kali dalam semenit: jangan dicoba lagi, pakai versi tanpa 3D. */
const SEMENIT = 60_000;

const HpGyaru = () => {
  const akar = useRef(null);
  const babak = useRef(0); // supaya mesin yang dinyalakan ulang tidak kembali ke awal
  const hilang = useRef(0);
  const [isi, setIsi] = useState(null);
  const [gagal, setGagal] = useState(false);
  const [mulai, setMulai] = useState({ ke: 0, rata: false });
  const [mulaiPada] = useState(() => performance.now() + TIRAI);
  const diam = useMotionOff();
  const [sistemDiam] = useState(() => !diam && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const { key } = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    let batal = false;
    muatSemua().then(
      (x) => !batal && setIsi(x),
      () => !batal && setGagal(true),
    );
    return () => { batal = true; };
  }, []);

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
    const mesin = isi.bukaGyaru(akar.current, {
      data: isi.data,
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
  }, [isi, mulai, diam, mulaiPada]);

  const tutup = () => (key === 'default' ? navigate('/mini-games') : navigate(-1));
  const labelJeda = diam ? 'Putar animasi' : 'Jeda animasi';

  return (
    <>
      <Seo {...PAGES.hpGyaru} />
      {createPortal(
        <main ref={akar} className="gyaru" data-no-petals data-lenis-prevent>
          <Link to="/" className="atas" aria-label="Armeniaca, ke beranda">
            <img src={LOGO} width="760" height="289" alt="" />
          </Link>
          <div className="kanan">
            {!sistemDiam && (
              <button type="button" className="bulatan" aria-label={labelJeda} title={labelJeda} onClick={() => setMotionOff(!diam)}>
                <i className={diam ? 'ri-play-circle-line' : 'ri-pause-circle-line'} aria-hidden="true" />
              </button>
            )}
            <button type="button" className="bulatan" aria-label="Tutup HP Gyaru" title="Tutup HP Gyaru" onClick={tutup}>
              <i className="ri-close-line" aria-hidden="true" />
            </button>
          </div>
          {gagal ? (
            <div className="tunggu" role="alert">
              <p>HP-nya gagal dibuka. Periksa koneksi internetmu, lalu coba lagi.</p>
              <button type="button" className="tombol" onClick={() => window.location.reload()}>Coba lagi</button>
            </div>
          ) : (
            <p className="tunggu" role="status">HP-nya didandani dulu…</p>
          )}
        </main>,
        document.body,
      )}
    </>
  );
};

export default HpGyaru;
