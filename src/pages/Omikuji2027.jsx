/**
 * Keberuntungan 2027 — /mini-games/omikuji/2027 (short link /2027).
 *
 * One paper for the whole year, drawn at the same table as the daily slip
 * (pages/Omikuji.jsx) but before the sunrise: shake the box, open your
 * drawer, and find the rank, a branch of apricot with twelve blossoms (one
 * per month, some in full bloom), a superstition with Arme's answer for each
 * month, and that drawer's photo of Eli. The number stays the same all year, so it can be
 * read again and compared with a friend's (?dari=<number>).
 *
 * Copy: data/omikujiTahun.js and data/omikujiOmens.js. Draw and storage: lib/omikujiTahun.js.
 */

import React, { useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import Seo from '../components/Seo';
import { BranchAhead } from '../components/omikuji/Branch';
import DrawerPhoto from '../components/omikuji/DrawerPhoto';
import { MiniSlip } from '../components/omikuji/Slip';
import Table from '../components/omikuji/Table';
import { YearSlip } from '../components/omikuji/YearSlip';
import { isCalm } from '../components/omikuji/OmikujiStage';
import { play } from '../components/omikuji/sounds';
import { TIER_COLOURS } from '../components/omikuji/tierColours';
import { useMedia } from '../components/omikuji/useMedia';
import { useTable } from '../components/omikuji/useTable';
import { ResultShare } from '../components/minigames/ResultShare';
import { PAGES, pageUrl } from '../lib/pageMeta';
import { countPlay } from '../lib/playCounter';
import { getJakartaDate } from '../lib/petikanStorage';
import { CAT_LINES } from '../data/omikujiOmens';
import { YEAR, YEAR_PATH, YEAR_SHORT } from '../data/omikujiTahun';
import { bookEntries, bookStats, visitorId } from '../lib/omikuji';
import FilmButton from '../components/omikuji/FilmButton';
import { drawYearCard, yearCardLayers } from '../lib/omikujiCard';
import {
  branchWords, parseYearFriend, recordYearOpened, recordYearTied, together, yearShareLine, yearShareUrl, yearSlip, yearState,
} from '../lib/omikujiTahun';
import './omikuji.css';

const PAGE_URL = pageUrl(YEAR_PATH);
const CARD_URL = pageUrl(YEAR_SHORT);

/** The month to read first: the best one, or else the month we are in. */
const firstMonth = (r) => {
  const today = getJakartaDate(new Date());
  return r.best ?? (today.startsWith(String(YEAR)) ? Number(today.slice(5, 7)) - 1 : 0);
};

/** A black cat passes by. Bad luck, they say. */
const CAT = { id: 'cat', name: 'Elus kucing hitamnya', lines: CAT_LINES };

const Compare = ({ friend, mine }) => (
  <section className="omk-compare" aria-label="Kertasmu dan kertas temanmu">
    <MiniSlip label="Temanmu" no={friend.no} tier={friend.tier} arme={branchWords(friend, 'nya')[0]} />
    <MiniSlip label="Kamu" no={mine.no} tier={mine.tier} arme={branchWords(mine)[0]} />
    <p>{together(friend, mine)}</p>
  </section>
);

const Omikuji2027 = () => {
  const [params] = useSearchParams();
  const friend = useMemo(() => parseYearFriend(params.get('dari')), [params]);
  const [init] = useState(() => yearState(visitorId()));
  const r = useMemo(() => yearSlip(init.no), [init.no]);
  const month = firstMonth(r);
  const [tied, setTied] = useState(init.tied);
  const [stats] = useState(bookStats);
  const [found] = useState(() => bookEntries().map((e) => ({ no: e.no, colour: TIER_COLOURS[e.tier.id] })));
  const stage = useRef(null);
  const slip = useRef(null);
  const table = useTable({ start: init.opened ? 'open' : 'ready', stage, slip });
  const { phase, folding, unfold, leaving } = table;
  const beside = useMedia('(min-width: 900px)');

  const take = () => table.take(r.tier, () => {
    recordYearOpened();
    countPlay('omikuji');
  }, () => {
    if (!isCalm()) play('branch', r.months.map((m) => m.bloom)); // in step with the blossoms
  });
  const tie = () => table.putAway('tie', r.no, recordYearTied, () => setTied(true));

  let line = 'Menurut takhayul. Jangan dipercaya, ya.';
  if (phase === 'left') line = 'Kertasmu sudah di tali.';
  else if (friend) line = `Temanmu dapat nomor ${friend.no}. Ambil kertasmu, lalu bandingkan.`;

  const share = (
    <ResultShare
      text={yearShareLine(r, yearShareUrl(r, PAGE_URL))}
      drawCard={() => drawYearCard(r, CARD_URL)}
      cardKey={`${YEAR}-${r.no}`}
      filename={`keberuntungan-${YEAR}-${r.no}.jpg`}
      title={`Keberuntungan ${YEAR}`}
      onShare={() => countPlay('omikuji_share')}
      dark
    />
  );
  const photo = <DrawerPhoto no={r.no} fresh={beside && unfold} />;

  return (
    <div className="omk">
      <Seo {...PAGES.omikuji2027} />
      <Table
        stage={stage}
        table={table}
        no={r.no}
        tied={stats.tied + (init.tied ? 1 : 0)}
        found={found}
        hour="dawn"
        title={`Keberuntungan ${YEAR}`}
        line={line}
        guest={CAT}
        onTake={take}
        ahead={<BranchAhead omen={r.months[month].omen} />}
        left={(
          <>
            <button type="button" className="omk-pill" onClick={table.readAgain}>Lihat kertasnya lagi</button>
            <p className="omk-hint">Buka lagi kapan saja sepanjang {YEAR}.</p>
            <div className="omk-share">{share}</div>
          </>
        )}
      >
        <YearSlip ref={slip} r={r} month={month} unfold={unfold} leaving={leaving} photo={beside ? null : photo} />
        {beside && photo}
        <div className="omk-side">
          <div className="omk-choices">
            {tied
              ? <button type="button" className="omk-pill is-second" onClick={table.foldAgain}>Lipat lagi</button>
              : <button type="button" className="omk-pill" onClick={tie} disabled={folding}>Ikat di tali</button>}
          </div>
          {friend && <Compare friend={friend} mine={r} />}
          <div className="omk-share">
            {share}
            <FilmButton
              film={() => ({
                no: r.no, tier: r.tier.id, hour: 'dawn', guest: CAT.id, tied: stats.tied,
                title: `Keberuntunganku di ${YEAR}?`, line: 'Kata takhayul. Jangan dipercaya, ya.', stay: 4.4,
                layers: yearCardLayers(r, CARD_URL),
              })}
              filename={`keberuntungan-${YEAR}-${r.no}.mp4`}
              title={`Keberuntungan ${YEAR}`}
              onShare={() => countPlay('omikuji_share')}
            />
          </div>
        </div>
      </Table>
      {friend && phase === 'left' && <div className="omk-below"><Compare friend={friend} mine={r} /></div>}
      <footer className="omk-foot">
        <p className="omk-next">
          Tiap hari juga ada satu kertas baru di <Link to="/mini-games/omikuji">Omikuji Lembayung</Link>.
        </p>
        <p>
          Takhayulnya memang beredar, di Indonesia, Jepang, dan banyak negara lain. Yang pakai “kata wota” cuma candaan di sini. Ini buat
          lucu-lucuan, bukan ramalan: nggak ada satu pun yang bikin sial, termasuk kucing hitamnya.
        </p>
        <p>
          Karya penggemar, bukan resmi JKT48. Jawaban di kertas ini kata Arme, bukan kata Eli. Tanggal dan lagunya dari catatan
          Armeniaca, gambar Eli di meja dari Lemari Eli, dan fotonya dari arsip Armeniaca.
        </p>
      </footer>
    </div>
  );
};

export default Omikuji2027;
