/**
 * /mini-games — the Armeniaca arcade.
 *
 * Games are a way to remember moments, not the goal (docs/prinsip-armeniaca.md),
 * so the page leads with today's small routine ("Hari ini"), then one
 * featured game, then the rest. Every card shows the game's own art and
 * where this visitor stands (read from what the games keep in the browser;
 * see lib/arcadeStatus.js). Layout borrows the "pick your experience"
 * pattern (big type, thin-lined cards with a label, divider and an arrow
 * row) in Armeniaca's own colours and type.
 */

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import Seo from '../components/Seo';
import { PAGES, pageUrl } from '../lib/pageMeta';
import { POHON_APRIKOT_POOL } from '../data/pohonAprikot';
import { armepackStatus, memoryStatus, quizStatus, todayList } from '../lib/arcadeStatus';
import { tebakStatus } from '../lib/tebakHarian';
import {
  STREAK_FREEZE_COST,
  STREAK_REPAIR_COST,
  ackMilestone,
  buyFreeze,
  markDayDone,
  repairStreak,
  streakStatus,
} from '../lib/arcadeStreak';
import { gameBuahToday } from '../lib/gameRewards';
import { ResultShare } from '../components/minigames/ResultShare';
import { useEliNotes } from '../hooks/useEliNotes';
import TopLaguArt from '../components/minigames/TopLaguArt';
import { readTopLaguStatus } from '../lib/songSorter';
import { kapanStatus } from '../lib/kapanIni';
import { omikujiStatus } from '../lib/omikuji';
import { yearCard } from '../lib/omikujiTahun';
import { YEAR, YEAR_PATH } from '../data/omikujiTahun';
import omikujiTable from '../assets/omikuji/table-card.webp';
import yearTable from '../assets/omikuji/table-card-2027.webp';
import { FIGURE_PICTURES } from '../components/omikuji/omenPictures';
import { QUIZ_MIN_NOTES, quizPool } from '../lib/eliNotes';
import { LEMARI_IN_HUB, LEMARI_ITEMS } from '../data/lemari';
import { EKSPRESI } from '../data/lemariWajah';
import { MukaKecil } from '../components/lemari/PilihKartu';
import { IRAMA_IN_HUB, IRAMA_SONGS } from '../data/irama';
import './miniGamesHub.css';

const EM = (f) => `/EmoteLabs/${encodeURI(f)}`;
// Small copies for the page itself (scripts/build-omikuji-stickers.mjs).
const PACK_ART = ['lightstick', 'sparkling', 'score10'].map((n) => `/minigames/arme/${n}.webp`);
// A coarse mosaic for the Kapan Ini? card (colours only, no photo).
const KAPAN_TILES = ['#2b211b', '#3d2a2e', '#5e1f26', '#5e1f26', '#3d2a2e', '#2b211b', '#3d2a2e', '#7c2d34', '#e0a3a8', '#dfae42', '#7c2d34', '#3d2a2e', '#5e1f26', '#9e3e4a', '#fdf6e3', '#f0d5a0', '#9e3e4a', '#5e1f26', '#3d2a2e', '#7c2d34', '#e0a3a8', '#c8952a', '#7c2d34', '#3d2a2e'];
const MEMORY_TILES = ['/archive/img-036.webp', null, '/archive/img-142.webp', null, null, '/archive/img-211.webp'];
const LEMARI_MUKA = [['ngakak', '#ffe3a8'], ['kucing', '#cfe9f7'], ['gembung', '#d9cffa']];
// Only games that are actually being built. "Kuis Harian" became Tebak
// Momen harian, and "Ritme" only showed because Irama is hidden, so both
// went (P7 of the mini-games report). The row hides itself when empty.
const SOON = [];
const STREAK_URL = pageUrl('/mini-games');

const useStatus = (tebakReady) => {
  const read = useCallback(() => {
    const armepack = armepackStatus(POHON_APRIKOT_POOL);
    const quiz = quizStatus();
    const memory = memoryStatus();
    const tebak = tebakReady ? tebakStatus() : null;
    const kapan = kapanStatus();
    const omikuji = omikujiStatus();
    const today = todayList({ armepack, quiz, memory, tebak, kapan: kapan.live ? kapan : null, omikuji: omikuji.live ? omikuji : null });
    // A finished item counts for the streak even when its game didn't say
    // so itself (e.g. a pluck from before the streak existed).
    if (today.some((x) => x.done)) markDayDone();
    return { armepack, quiz, memory, today, streak: streakStatus(), buahToday: gameBuahToday(), topLagu: readTopLaguStatus(), kapan, omikuji, year: yearCard() };
  }, [tebakReady]);
  const [status, setStatus] = useState(read);
  useEffect(() => {
    setStatus(read());
    // Coming back from a game in another tab, or buah spent here: refresh.
    const refresh = () => setStatus(read());
    window.addEventListener('focus', refresh);
    window.addEventListener('aprikot:buah', refresh);
    return () => {
      window.removeEventListener('focus', refresh);
      window.removeEventListener('aprikot:buah', refresh);
    };
  }, [read]);
  return [status, () => setStatus(read())];
};

const Arrow = ({ children }) => (
  <span className="hub-arrow">
    {children} <i className="ri-arrow-right-line" />
  </span>
);

// ── Pieces ───────────────────────────────────────────────────────────

/** The arcade streak: days in a row, freezes, a repair offer, never a scolding. */
const Streak = ({ s, onChange }) => {
  const [note, setNote] = useState(null);
  const buy = () => {
    setNote(buyFreeze() ? 'Pembeku siap. Kalau kamu absen sehari, streak tetap aman.' : `Butuh ${STREAK_FREEZE_COST} buah untuk satu pembeku.`);
    onChange();
  };
  const repair = () => {
    const n = repairStreak();
    setNote(n ? `Tersambung lagi: ${n} hari.` : `Butuh ${STREAK_REPAIR_COST} buah untuk menyambung.`);
    onChange();
  };
  return (
    <div className="hub-streak">
      <p className="hub-streak__main">
        <i className="ri-fire-fill" aria-hidden="true" />
        {s.current > 0
          ? <span><b>{s.current}</b> hari berturut-turut{s.best > s.current ? <span className="hub-streak__best"> · terbaik {s.best}</span> : null}</span>
          : <span>Selesaikan satu butir untuk memulai streak.</span>}
      </p>
      <p className="hub-streak__row">
        <span title="Pembeku dipakai otomatis saat kamu absen sehari">
          <i className="ri-snowflake-line" aria-hidden="true" /> {s.freezes}/{s.freezeMax} pembeku
        </span>
        {s.freezes < s.freezeMax && (
          <button type="button" className="hub-streak__btn" onClick={buy}>Beli · {STREAK_FREEZE_COST} 🍑</button>
        )}
      </p>
      {s.froze > 0 && <p className="hub-streak__note">{s.froze} pembeku terpakai untuk hari yang terlewat. Streak-mu aman.</p>}
      {s.canRepair && (
        <p className="hub-streak__note">
          Streak {s.brokenLength} harimu sempat terputus.{' '}
          <button type="button" className="hub-streak__btn" onClick={repair}>Sambung lagi · {STREAK_REPAIR_COST} 🍑</button>
        </p>
      )}
      {note && <p className="hub-streak__note" role="status">{note}</p>}
    </div>
  );
};

/** 7, 30 and 100 days: a small celebration with a card to share. */
const Milestone = ({ n, onClose }) => (
  <div className="hub-milestone" role="status">
    <span className="hub-eyebrow">Streak arcade</span>
    <p className="hub-milestone__big">{n} hari</p>
    <p className="hub-milestone__text">Berturut-turut main sambil mengingat. Terima kasih sudah mampir tiap hari.</p>
    <div className="hub-milestone__actions">
      <ResultShare
        text={`Streak Arcade Armeniaca: ${n} hari berturut-turut 🔥\n${STREAK_URL}`}
        story={{ title: 'Streak Arcade', sub: 'hari berturut-turut', big: String(n), emote: EM('Arme_Sparkling_2026-05-27-07-52-00.webp'), url: STREAK_URL }}
        filename={`streak-arcade-${n}.png`}
        title="Streak Arcade"
      />
      <button type="button" className="hub-streak__btn" onClick={onClose}>Tutup</button>
    </div>
  </div>
);

const Today = ({ items, streak, buahToday, onChange }) => {
  const done = items.filter((x) => x.done).length;
  return (
    <aside className="hub-today" aria-label="Rutinitas hari ini">
      <div className="hub-today__head">
        <span className="hub-eyebrow">Hari ini</span>
        <span className="hub-today__count">{done}/{items.length}</span>
      </div>
      {streak.milestone && <Milestone n={streak.milestone} onClose={() => { ackMilestone(streak.milestone); onChange(); }} />}
      <ul>
        {items.map((x) => (
          <li key={x.id}>
            <Link to={x.to} className={`hub-today__row ${x.done ? 'is-done' : ''}`}>
              <span className="hub-check" aria-hidden="true">{x.done ? <i className="ri-check-line" /> : null}</span>
              <span className="hub-today__text">
                <b>{x.label}</b>
                <span>{x.detail}</span>
              </span>
              {!x.done && <i className="ri-arrow-right-line hub-today__go" aria-hidden="true" />}
            </Link>
          </li>
        ))}
      </ul>
      <Streak s={streak} onChange={onChange} />
      <p className="hub-today__foot">
        {done === items.length ? 'Semua beres. Sampai besok!' : 'Reset setiap tengah malam WIB.'}
        {' '}Buah dari game hari ini: {buahToday.total}/{buahToday.max} 🍑
      </p>
    </aside>
  );
};

const Featured = ({ s }) => {
  const pct = s.total ? Math.round((s.owned / s.total) * 100) : 0;
  return (
    <Link to="/armepack" className="hub-featured group">
      <div className="hub-featured__art" aria-hidden="true">
        {PACK_ART.map((src, i) => (
          <img key={src} src={src} alt="" loading="lazy" className={`hub-pack hub-pack--${i}`} />
        ))}
      </div>
      <div className="hub-featured__body">
        <span className="hub-eyebrow">Unggulan · koleksi kartu harian</span>
        <h2 className="hub-title hub-title--xl">ArmePack</h2>
        <p className="hub-text">
          Tiga kartu tiap hari dari <i>The Life of Armeniaca</i>. Kumpulkan ke dalam <b>Binder</b>, lengkapi set, tukar kartu dobel jadi buah.
        </p>
        <div className="hub-stats">
          <div><b>{s.owned}/{s.total}</b><span>kartu</span></div>
          <div><b>{s.setsComplete}/{s.setsTotal}</b><span>set lengkap</span></div>
          <div><b>{s.buah}</b><span>buah</span></div>
        </div>
        <div className="hub-bar" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Progres koleksi ArmePack">
          <span style={{ width: `${pct}%` }} />
        </div>
        <div className="hub-featured__foot">
          <span className={`hub-chip ${s.canPluck ? 'is-ready' : ''}`}>
            {s.canPluck ? '● Petikan gratis siap' : 'Sudah dipetik hari ini'}
            {s.rewardsWaiting > 0 ? ` · ${s.rewardsWaiting} hadiah set menunggu` : ''}
          </span>
          <span className="hub-btn">{s.canPluck ? 'Petik sekarang' : 'Buka binder'} <i className="ri-arrow-right-line" /></span>
        </div>
      </div>
    </Link>
  );
};

const GameCard = ({ to, label, title, text, art, status, cta = 'Main', locked = false }) => {
  const Tag = locked ? 'div' : Link;
  return (
    <Tag {...(locked ? {} : { to })} className={`hub-card group ${locked ? 'is-locked' : ''}`}>
      <div className="hub-card__art" aria-hidden="true">{art}</div>
      <div className="hub-card__body">
        <span className="hub-eyebrow">{label}</span>
        <h3 className="hub-title">{title}</h3>
        <p className="hub-text">{text}</p>
        <div className="hub-card__foot">
          <span className="hub-card__status">{status}</span>
          {!locked && <Arrow>{cta}</Arrow>}
        </div>
      </div>
    </Tag>
  );
};

// ── Page ─────────────────────────────────────────────────────────────

const MiniGames = () => {
  const { notes } = useEliNotes();
  const tebak = useMemo(() => quizPool(notes), [notes]);
  const [{ armepack, memory, today, streak, buahToday, topLagu, kapan, omikuji, year }, refresh] = useStatus(tebak.ready);

  return (
    <div className="hub min-h-screen pb-20">
      <Seo {...PAGES.miniGames} />

      <header className="hub-hero">
        <div className="hub-wrap hub-hero__grid">
          <div>
            <span className="hub-eyebrow"><i className="ri-gamepad-line" /> Arcade Armeniaca</span>
            <h1 className="hub-hero__title">
              Main sambil<br /><span>mengingat.</span>
            </h1>
            <p className="hub-hero__lead">
              Setiap game di sini dibuat dari arsip penggemar. Menang itu bonus; yang penting momennya teringat lagi.
            </p>
          </div>
          <Today items={today} streak={streak} buahToday={buahToday} onChange={refresh} />
        </div>
      </header>

      <main className="hub-wrap">
        <Featured s={armepack} />

        <div className="hub-grid">
          {LEMARI_IN_HUB && (
            <GameCard
              to="/mini-games/lemari"
              label="Dandan · photobooth"
              title="Lemari Eli"
              text="Dandani Eli dengan kostum panggungnya, pilih muka imutnya, tempel stiker, lalu simpan jadi photobooth."
              status={`${LEMARI_ITEMS.filter((i) => i.slot !== 'bg').length} item · ${EKSPRESI.length} muka`}
              cta="Dandani"
              art={
                <div className="flex h-full w-full items-center justify-center gap-2 rounded-xl p-2.5" style={{ background: '#ffd6e0' }}>
                  {LEMARI_MUKA.map(([muka, warna]) => <MukaKecil key={muka} ekspresi={muka} className="w-[31%] rounded-xl border-[3px] border-[#fffdf8]" style={{ background: warna }} />)}
                </div>
              }
            />
          )}
          <GameCard
            to="/mini-games/hp-gyaru"
            label="Iseng · 3D"
            title="HP Gyaru Eli"
            text="HP lipat berpita macan, didandani seperti outfit Eli di Jogja. Tulis sesuatu untuk Eli di balik tutup baterainya."
            status="Satu permata, satu show"
            cta="Buka"
            art={<img src="/minigames/hp-gyaru.webp" alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover" />}
          />
          <GameCard
            to="/mini-games/kapan-ini"
            label="Teka-teki foto · harian"
            title="Kapan Ini?"
            cta="Tebak"
            text="Satu foto arsip tiap hari, mula-mula berupa mozaik. Tebak bulan dan tahunnya dalam enam kesempatan."
            status={kapan.done ? <>Hari ini <b>{kapan.solved ? kapan.guesses : 'X'}/{kapan.max}</b></> : kapan.live ? `Teka-teki #${kapan.number} menunggu` : 'Mulai 3 Desember'}
            art={
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-2.5" style={{ background: 'linear-gradient(135deg, #2b211b, #4a3a2e)' }}>
                <div className="grid grid-cols-6 overflow-hidden rounded-md shadow-lg" style={{ width: '8.25rem', height: '5.5rem' }}>
                  {KAPAN_TILES.map((c, i) => <span key={i} style={{ background: c }} />)}
                </div>
                <div className="flex gap-1.5 text-[0.62rem] font-black">
                  <span className="rounded-full bg-[#fffaf0] px-2 py-0.5 text-[color:var(--retro-burgundy)]">Mar 2025 <i className="ri-arrow-left-double-line" /></span>
                  <span className="rounded-full bg-[#dfae42] px-2 py-0.5 text-[#3d342b]">Agu 2024 <i className="ri-arrow-left-s-line" /></span>
                </div>
              </div>
            }
          />
          {year && (
            <GameCard
              to={YEAR_PATH}
              label="Satu kertas untuk setahun"
              title={`Keberuntungan ${YEAR}`}
              cta={year.tier ? 'Lihat' : 'Cek'}
              text="Apa kata takhayul soal tahunmu? Tiap bulan ada satu, dan Arme punya jawabannya. Bandingkan dengan kertas temanmu."
              status={year.tier ? <>Kertasmu <b>No. {year.no} · <span lang="ja">{year.tier.kanji}</span></b></> : 'Kertasmu belum dibuka'}
              art={
                <img src={yearTable} alt="" width="820" height="394" loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-cover" />
              }
            />
          )}
          <GameCard
            to="/mini-games/omikuji"
            label="Satu hari satu takhayul"
            title="Omikuji Lembayung"
            cta="Tarik"
            text="Mujur atau apes? Kocok kotaknya, lalu buka laci nomormu. Di dalamnya ada kertas dari Arme dan satu foto Eli."
            status={omikuji.done ? <>Hari ini <b>No. {omikuji.no} · <span lang="ja">{omikuji.kanji}</span></b></> : omikuji.live ? <>Hari ini <b>{omikuji.omen.inline}</b></> : 'Mulai 17 Desember'}
            art={
              <>
                <img src={omikujiTable} alt="" width="820" height="394" loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-cover" />
                <img src={FIGURE_PICTURES[omikuji.omen.id]} alt="" loading="lazy" decoding="async" className="absolute bottom-[3%] left-[71%] h-[24%]" />
              </>
            }
          />
          <GameCard
            to="/mini-games/memory"
            label="Memori · harian & tantangan"
            title="Pasangkan Momen"
            text="Cocokkan pasangan foto Eli dari arsip. Papan harian dengan peringkat, plus Mode Tantangan 7 tingkat."
            status={<>{memory.dailyDone}/{memory.dailyTotal} papan hari ini{memory.challenge ? <> · <i className="ri-trophy-line" /> {memory.challenge}</> : ''}</>}
            art={
              <div className="hub-tiles">
                {MEMORY_TILES.map((src, i) => (
                  <span key={i} className={`hub-tile ${src ? 'is-open' : ''}`}>{src ? <img src={src} alt="" loading="lazy" /> : <i className="ri-question-mark" />}</span>
                ))}
              </div>
            }
          />
          <GameCard
            to="/mini-games/tebak-momen"
            label="Tebakan · dari Eli Notes"
            title="Tebak Momen"
            text="Eli bilang ini di live hari apa? Lima kutipan, lengkap dengan cerita di baliknya."
            locked={!tebak.ready}
            status={tebak.ready
              ? 'Siap dimainkan'
              : <>Terbuka setelah {QUIZ_MIN_NOTES} kutipan · <b>{Math.min(tebak.quoted.length, QUIZ_MIN_NOTES)}/{QUIZ_MIN_NOTES}</b></>}
            art={
              <div className="hub-quote">
                <span className="hub-quote__tape" />
                <span className="hub-quote__text">“Kok kalian bisa sih?”</span>
                <span className="hub-quote__opts"><span>Rabu</span><span className="is-right">Kamis</span><span>Sabtu</span></span>
              </div>
            }
          />
          <GameCard
            to="/mini-games/top-lagu"
            label="Peringkat · edisi 2026"
            title="Top 10 Lagu Eli"
            text="Pilih satu dari dua lagu unit yang pernah Eli bawakan di teater sampai Top 10-mu terbentuk, lalu bagikan posternya."
            status={topLagu.done ? <>Nomor satumu: <b>{topLagu.top}</b></> : topLagu.started ? 'Lanjutkan pilihanmu' : 'Edisi 2026 · bisa dilanjut nanti'}
            cta={topLagu.started && !topLagu.done ? 'Lanjut' : topLagu.done ? 'Lihat' : 'Mulai'}
            art={<TopLaguArt />}
          />
          {IRAMA_IN_HUB && (
            <GameCard
              to="/mini-games/irama"
              label="Ritme · unit song di teater"
              title="Irama Eli"
              text="Ketuk irama unit song yang pernah Eli bawakan, dengan Eli di panggung memakai kostum lagunya."
              status={`${IRAMA_SONGS.length} lagu · 3 tingkat`}
              cta="Main"
              art={
                <svg viewBox="0 0 240 120" role="presentation" className="h-full w-full">
                  <rect width="240" height="120" rx="10" fill="#2a1418" />
                  {[60, 120, 180].map((x) => <rect key={x} x={x} y="0" width="1" height="120" fill="#d4a574" opacity="0.3" />)}
                  <rect x="0" y="96" width="240" height="2" fill="#f3c969" />
                  {[[30, 84, '#f6bfcb'], [90, 50, '#fff4e6'], [150, 70, '#fff4e6'], [210, 22, '#f6bfcb']].map(([cx, cy, fill]) => (
                    <g key={cx} transform={`translate(${cx} ${cy})`}>
                      {[0, 72, 144, 216, 288].map((a) => <ellipse key={a} cx="0" cy="-6" rx="5" ry="7" fill={fill} stroke="#c25b74" strokeWidth="0.8" transform={`rotate(${a})`} />)}
                      <circle r="3" fill="#7c2d34" />
                    </g>
                  ))}
                </svg>
              }
            />
          )}
          <GameCard
            to="/armeniacaTown"
            label="Jelajah · tumbuh bersama"
            title="ArmeniacaTown"
            text="Kota kecil yang tumbuh dari setiap siraman penggemar. Jelajahi sudut-sudutnya."
            status="Sudut baru terbuka seiring kota tumbuh"
            cta="Jelajahi"
            art={
              <div className="hub-town">
                <svg viewBox="0 0 240 120" role="presentation">
                  <circle cx="200" cy="28" r="14" fill="#e3bd6a" opacity="0.9" />
                  <path d="M0 96 Q60 80 120 92 T240 88 V120 H0Z" fill="#c8b39a" />
                  <rect x="22" y="58" width="34" height="40" fill="#fffaf0" stroke="#5c4a3a" strokeWidth="2" />
                  <path d="M18 60 L39 40 L60 60Z" fill="#7c2d34" />
                  <rect x="34" y="78" width="10" height="20" fill="#5c4a3a" />
                  <rect x="70" y="48" width="44" height="50" fill="#fffaf0" stroke="#5c4a3a" strokeWidth="2" />
                  <path d="M66 50 L92 28 L118 50Z" fill="#c8952a" />
                  <rect x="78" y="58" width="10" height="10" fill="#e3bd6a" /><rect x="96" y="58" width="10" height="10" fill="#e3bd6a" />
                  <rect x="150" y="66" width="30" height="32" fill="#fffaf0" stroke="#5c4a3a" strokeWidth="2" />
                  <path d="M146 68 L165 50 L184 68Z" fill="#7c2d34" />
                  <rect x="196" y="70" width="6" height="28" fill="#5c4a3a" />
                  <circle cx="199" cy="62" r="16" fill="#4f6b5a" /><circle cx="191" cy="56" r="4" fill="#e0a3a8" /><circle cx="206" cy="64" r="4" fill="#e0a3a8" />
                </svg>
                <img src="/minigames/arme/arrive.webp" alt="" loading="lazy" />
              </div>
            }
          />
        </div>

        {SOON.length > 0 && (
          <p className="hub-soon">
            <span className="hub-eyebrow">Segera hadir</span>
            {SOON.map((g) => <span key={g.title} className="hub-soon__item"><i className={g.icon} /> {g.title}</span>)}
          </p>
        )}
      </main>
    </div>
  );
};

export default MiniGames;
