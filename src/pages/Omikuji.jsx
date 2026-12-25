/**
 * Omikuji Lembayung — /mini-games/omikuji (short link /omikuji; each rank
 * also has its own address, e.g. /mini-games/omikuji/daikichi, so a shared
 * slip's link preview shows the rank).
 *
 * A once-a-day paper slip from Arme, the way a shrine omikuji works: shake
 * the box (hold the button, or move the box itself), a numbered stick comes
 * out, the drawer with that number holds your slip. The slip has a rank
 * (末吉 up to 大大吉), one line from Arme, three fan-life lines, a pantun
 * kilat, a unit song Eli performed, one thing Eli told about herself in a
 * live (the fact is printed with the live's date), an hour she often starts
 * her lives, and that drawer's photo of Eli. Then tie it on the cord or keep
 * it in the Buku Omikuji, where every number found can be opened again.
 * Nothing to win: no buah, no prizes.
 *
 * The scene is components/omikuji/OmikujiStage.jsx (a still picture, then
 * 3D). The page never depends on it: every step also works without. The
 * table and its steps (components/omikuji/Table.jsx, useTable.js) are shared
 * with the paper for the whole year, pages/Omikuji2027.jsx.
 *
 * A shared link carries only the date and the slip number (?dari=), so a
 * friend sees that slip next to their own ("Tarik bareng").
 *
 * Copy and data: data/omikuji.js. Draw and storage: lib/omikuji.js. Story
 * card: lib/omikujiCard.js. Research: reports/Omikuji Lembayung keren dan
 * viral.md. In dev, ?hari=YYYY-MM-DD plays as that day (like Kapan Ini?).
 */

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import Seo from '../components/Seo';
import OmikujiStage from '../components/omikuji/OmikujiStage';
import OmikujiBook from '../components/omikuji/OmikujiBook';
import DrawerPhoto from '../components/omikuji/DrawerPhoto';
import { MiniSlip, Slip } from '../components/omikuji/Slip';
import Table, { SoundSwitch, Title } from '../components/omikuji/Table';
import { TIER_COLOURS } from '../components/omikuji/tierColours';
import { useMedia } from '../components/omikuji/useMedia';
import { useTable } from '../components/omikuji/useTable';
import YearLink from '../components/omikuji/YearLink';
import { ResultShare, StreakNote } from '../components/minigames/ResultShare';
import { PAGES, pageUrl } from '../lib/pageMeta';
import { markDayDone } from '../lib/arcadeStreak';
import { countPlay } from '../lib/playCounter';
import { getJakartaDate } from '../lib/petikanStorage';
import { OMIKUJI_LAUNCH, OMIKUJI_PATH } from '../data/omikuji';
import { YEAR, YEAR_PATH } from '../data/omikujiTahun';
import {
  bookEntries, bookStats, composeSlip, dayIndex, dayNumber, drawFor, editionFor, hasRibbon, isFirstOfYear, isLive, msToNextSlip,
  parseFriend, recordAction, recordOpened, shareLine, shareUrl, tierBySlug, todayState, visitorId, yesterdaySlip,
} from '../lib/omikuji';
import { drawOmikujiCard } from '../lib/omikujiCard';
import { yearInvites, yearState } from '../lib/omikujiTahun';
import './omikuji.css';

const GAME_META = PAGES.omikuji || {
  path: OMIKUJI_PATH,
  title: 'Omikuji Lembayung · Mini Games',
  description: 'Omikuji Lembayung: satu kertas semangat sehari dari Arme.',
};

const GAME_URL = pageUrl(OMIKUJI_PATH);
const CARD_URL = pageUrl('/omikuji');

const longDate = new Intl.DateTimeFormat('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Jakarta' });
const shortDate = new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', timeZone: 'Asia/Jakarta' });
const wibDay = (d) => new Date(`${d}T12:00:00+07:00`);
const launchLabel = longDate.format(wibDay(OMIKUJI_LAUNCH));
const leftText = (ms) => {
  const m = Math.max(1, Math.ceil(ms / 60000));
  const h = Math.floor(m / 60);
  return h ? `${h} jam ${m % 60} menit` : `${m} menit`;
};
/**
 * Today's WIB date, rechecked every minute so a tab left open past midnight
 * gets the new slip. In dev, ?hari=YYYY-MM-DD plays as that day; production
 * ignores it. clock() is "now" for the streak.
 */
const useToday = () => {
  const [params] = useSearchParams();
  const asked = params.get('hari') || '';
  const override = import.meta.env.DEV && /^\d{4}-\d{2}-\d{2}$/.test(asked) ? asked : null;
  const [real, setReal] = useState(() => getJakartaDate(new Date()));
  useEffect(() => {
    const t = setInterval(() => setReal(getJakartaDate(new Date())), 60000);
    return () => clearInterval(t);
  }, []);
  const clock = useCallback(() => (override ? wibDay(override) : new Date()), [override]);
  return { today: override || real, clock };
};

const useNow = (ms) => {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), ms);
    return () => clearInterval(t);
  }, [ms]);
  return now;
};

/** Room for the photo beside the slip; otherwise it lies on the slip itself (omikuji.css has the same width). */
const BESIDE = '(min-width: 900px)';

const foundDrawers = () => bookEntries().map((e) => ({ no: e.no, colour: TIER_COLOURS[e.tier.id] }));

const friendLine = (friend, today) =>
  `Temanmu dapat nomor ${friend.no}${friend.date === today ? '' : ` tanggal ${shortDate.format(wibDay(friend.date))}`}. Tarik kertasmu, lalu bandingkan.`;

const Compare = ({ friend, mine }) => {
  const verdict =
    friend.no === mine.no ? 'Nomor kembar! Langka banget.' : friend.tier.id === mine.tier.id ? `Sama-sama ${mine.tier.kanji}. Kompak.` : 'Kertasnya beda, semangatnya sama.';
  return (
    <section className="omk-compare" aria-label="Kertasmu dan kertas temanmu">
      <MiniSlip label="Temanmu" no={friend.no} tier={friend.tier} arme={friend.slip.arme} />
      <MiniSlip label="Kamu" no={mine.no} tier={mine.tier} arme={mine.slip.arme} />
      <p>Kata Arme: {verdict}</p>
    </section>
  );
};

// ── Today's draw ─────────────────────────────────────────────────────

const Day = ({ today, clock, friend }) => {
  const id = useMemo(() => visitorId(), []);
  const result = useMemo(() => drawFor(id, today), [id, today]);
  const { tier, edition } = result;
  const ribbon = useMemo(() => hasRibbon(today), [today]);
  const firstOfYear = useMemo(() => isFirstOfYear(today), [today]);

  const [init] = useState(() => todayState(clock()));
  const [saved, setSaved] = useState(init);
  const stage = useRef(null);
  const slip = useRef(null);
  const table = useTable({ start: !init.opened ? 'ready' : init.action ? 'left' : 'open', stage, slip });
  const { phase, folding, unfold, leaving } = table;
  const [stats, setStats] = useState(bookStats);
  const [found] = useState(foundDrawers);
  const [year] = useState(() => ({ ...yearState(id), invites: yearInvites(clock()) }));
  const [streak, setStreak] = useState(null);
  const beside = useMedia(BESIDE);
  const now = useNow(30000);

  // ── Open, tie, keep ──
  const takeSlip = () => table.take(tier, () => {
    const yesterday = yesterdaySlip(today);
    recordOpened(result);
    countPlay('omikuji');
    if (tier.id === 'sue') countPlay('omikuji_sue');
    if (tier.id === 'dai') countPlay('omikuji_daikichi');
    if (yesterday?.tier === 'sue') countPlay('omikuji_kembali_sue');
    if (yesterday?.tier === 'dai') countPlay('omikuji_kembali_daikichi');
    setStreak(markDayDone(clock()));
    setStats(bookStats());
    setSaved(todayState(clock()));
    stage.current?.markFound([{ no: result.no, colour: TIER_COLOURS[tier.id] }]);
  });
  const act = (action) => table.putAway(action === 'tied' ? 'tie' : 'keep', result.no, () => {
    if (!recordAction(result.date, action)) return false;
    countPlay(action === 'tied' ? 'omikuji_ikat' : 'omikuji_simpan');
    return true;
  }, () => {
    setSaved(todayState(clock()));
    setStats(bookStats());
  });

  let line = 'Satu kertas setiap hari, dari Arme.';
  if (phase === 'left') line = `Kertas berikutnya ${leftText(msToNextSlip(new Date(now)))} lagi.`;
  else if (friend) line = friendLine(friend, today);
  else if (phase === 'ready' && firstOfYear) line = 'Kertas pertamamu di 2027!';
  else if (phase === 'ready' && ribbon) line = 'Pita lembayung titipan kemarin sudah Arme pasang.';
  else if (phase === 'ready' && edition) line = edition.greeting;

  let after = 'Tersimpan di Buku Omikuji.';
  if (saved.action === 'tied') {
    // Only a tied 末吉 earns the ribbon, and only after a 末吉 is the next slip never 末吉 (lib/omikuji).
    if (tier.id === 'sue') after = 'Sudah diikat. Besok Arme titip pita lembayung, dan kertasmu bukan 末吉 lagi.';
    else if (tier.low) after = 'Sudah diikat. Arme jagain di tali, ya.';
    else after = 'Terikat di tali, biar semangatnya awet di sini.';
  }

  const share = (
    <ResultShare
      text={shareLine(result, shareUrl(result, GAME_URL))}
      drawCard={() => drawOmikujiCard(result, CARD_URL, { first: firstOfYear })}
      cardKey={`${result.date}-${result.no}`}
      filename={`omikuji-lembayung-${result.no}.jpg`}
      title="Omikuji Lembayung"
      onShare={() => countPlay('omikuji_share')}
      dark
    />
  );
  const choices = [['tied', 'Ikat di tali'], ['kept', 'Simpan ke Buku']];

  return (
    <>
      <Table
        stage={stage}
        table={table}
        no={result.no}
        ribbon={ribbon}
        tied={stats.tied}
        found={found}
        hour={edition?.hour}
        title="Omikuji Lembayung"
        line={line}
        onTake={takeSlip}
        left={(
          <>
            {year.invites
              ? <Link to={YEAR_PATH} className="omk-pill">Cek keberuntungan {YEAR}</Link>
              : <button type="button" className="omk-pill" onClick={table.readAgain}>Lihat kertasnya lagi</button>}
            <p className="omk-hint">
              {after}
              {year.invites && <> <button type="button" onClick={table.readAgain}>Baca lagi</button></>}
            </p>
            <div className="omk-share">{share}</div>
          </>
        )}
      >
        <Slip
          ref={slip}
          r={result}
          ribbon={ribbon}
          firstOfYear={firstOfYear}
          unfold={unfold}
          leaving={leaving}
          photo={beside ? null : <DrawerPhoto no={result.no} />}
        />
        {beside && <DrawerPhoto no={result.no} fresh={unfold} />}
        <div className="omk-side">
          {!saved.action && (
            <p className="omk-advice">{tier.low ? 'Ikat saja di tali, biar Arme yang jaga.' : tier.rare ? 'Wah, kertas langka!' : 'Simpan yang ini, ya.'}</p>
          )}
          <div className="omk-choices">
            {!saved.action ? (
              <>
                {/* A low rank suggests tying it on the cord first, like at a shrine. */}
                {(tier.low ? choices : [choices[1], choices[0]]).map(([key, label], i) => (
                  <button key={key} type="button" className={`omk-pill${i ? ' is-second' : ''}`} onClick={() => act(key)} disabled={folding}>{label}</button>
                ))}
              </>
            ) : (
              <button type="button" className="omk-pill is-second" onClick={table.foldAgain}>Lipat lagi</button>
            )}
          </div>
          {friend && <Compare friend={friend} mine={result} />}
          <div className="omk-share">{share}</div>
          {streak && <StreakNote streak={streak} dark />}
        </div>
      </Table>

      <div className="omk-below">
        {friend && phase === 'left' && <Compare friend={friend} mine={result} />}
        <YearLink year={year} />
        <OmikujiBook stats={stats} id={id} />
      </div>
    </>
  );
};

// ── Before the launch ────────────────────────────────────────────────

const Locked = ({ today }) => {
  const days = Math.max(1, -dayIndex(today));
  const sample = useMemo(() => ({ ...composeSlip(4, 'contoh', OMIKUJI_LAUNCH), day: dayNumber(OMIKUJI_LAUNCH), edition: editionFor('2026-01-01') }), []);
  return (
    <>
      <div className="omk-track is-locked">
        <OmikujiStage />
        <div className="omk-front">
          <Title sub={`${days === 1 ? 'Besok' : `${days} hari lagi`} kotaknya dibuka. Arme masih menulis kertasnya.`}>Omikuji Lembayung</Title>
          <SoundSwitch />
        </div>
      </div>
      <div className="omk-below">
        <section className="omk-locked">
          <h2>Dibuka {launchLabel}, 00.00 WIB</h2>
          <p>
            Setiap hari satu kertas dari Arme. Kocok kotaknya, buka laci dengan nomormu, lalu temukan lagu unit dan satu fakta Eli dari live-nya.
            Ikat di tali atau simpan di Buku Omikuji.
          </p>
          <p>Ini contoh kertasnya.</p>
          <Slip r={sample} />
        </section>
      </div>
    </>
  );
};

// ── Page ─────────────────────────────────────────────────────────────

const Omikuji = () => {
  const { today, clock } = useToday();
  const { pathname } = useLocation();
  const [params] = useSearchParams();
  const rank = tierBySlug(pathname.replace(/\/+$/, '').split('/').pop());
  const meta = (rank && PAGES[`omikuji-${rank.slug}`]) || GAME_META;
  const friend = useMemo(() => parseFriend(params.get('dari')), [params]);
  return (
    <div className="omk">
      <Seo {...meta} />
      {isLive(today) ? <Day key={today} today={today} clock={clock} friend={friend} /> : <Locked today={today} />}
      <footer className="omk-foot">
        <p className="omk-next">
          Lanjut main <Link to="/mini-games/lemari">Lemari Eli</Link>, <Link to="/mini-games/kapan-ini">Kapan Ini?</Link>,{' '}
          <Link to="/mini-games/tebak-momen">Tebak Momen</Link>, atau{' '}
          <Link to="/mini-games">game lainnya</Link>.
        </p>
        <p>
          Ini cuma buat seru-seruan, bukan ramalan. Arme nggak bisa lihat masa depan; yang bikin harimu baik tetap usaha dan doamu.
        </p>
        <p>
          Karya penggemar, bukan resmi JKT48. Benda di tiap kertas diambil dari hal yang Eli ceritakan sendiri di live, lengkap dengan tanggal
          live-nya; kalimat lainnya kata Arme. Gambar Eli di meja berasal dari Lemari Eli, dan fotonya dari arsip Armeniaca.
        </p>
      </footer>
    </div>
  );
};

export default Omikuji;
