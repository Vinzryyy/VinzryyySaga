/**
 * Buku Omikuji: the cabinet again, straight on. Drawers already opened are
 * lit and carry their rank's ribbon; tapping one brings its slip back.
 */

import React, { useMemo, useState } from 'react';
import { ITEMS, ITEM_SPECIAL, SLIPS } from '../../data/omikuji';
import { badgeStatus, bookEntries, composeSlip, dayNumber, editionFor } from '../../lib/omikuji';
import front from '../../assets/omikuji/front-s.webp';
import { drawerAt, DRAWER, FRONT } from './stage/layout';
import { factText, MiniSlip, Slip } from './Slip';
import DrawerPhoto from './DrawerPhoto';
import { pressWord } from './useShaking';
import { TIER_COLOURS } from './tierColours';

const FACTS = Object.fromEntries([...ITEMS, ...Object.values(ITEM_SPECIAL)].map((f) => [f.id, f]));
const ARME_BY_NO = Object.fromEntries(SLIPS.map((s) => [s.no, s.arme]));
const shortDate = new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Jakarta' });
const [X0, X1, Y0, Y1] = FRONT;
const W = X1 - X0;
const H = Y1 - Y0;
const pct = (v) => `${(v * 100).toFixed(3)}%`;
const CELLS = Array.from({ length: 100 }, (_, i) => {
  const [x, y] = drawerAt(i + 1);
  return {
    no: i + 1,
    style: { left: pct((x - DRAWER.w / 2 - X0) / W), top: pct((Y1 - y - DRAWER.h / 2) / H), width: pct(DRAWER.w / W), height: pct(DRAWER.h / H) },
    // the same drawer cut out of the picture, for the ones that are lit
    lit: {
      backgroundImage: `url(${front})`,
      backgroundSize: `${pct(W / DRAWER.w)} ${pct(H / DRAWER.h)}`,
      backgroundPosition: `${pct((x - DRAWER.w / 2 - X0) / (W - DRAWER.w))} ${pct((Y1 - y - DRAWER.h / 2) / (H - DRAWER.h))}`,
    },
  };
});

const OmikujiBook = ({ stats, id }) => {
  // Re-read whenever the stats change (a slip opened, tied or kept).
  const entries = useMemo(() => (stats ? bookEntries() : []), [stats]);
  const badges = useMemo(() => badgeStatus(entries.map((e) => e.no)), [entries]);
  const byNo = useMemo(() => Object.fromEntries(entries.map((e) => [e.no, e])), [entries]);
  const [openNo, setOpenNo] = useState(null);
  const open = openNo ? byNo[openNo] : null;
  const got = badges.filter((b) => b.got);
  return (
    <section className="omk-book" aria-labelledby="omk-book-title">
      <h2 id="omk-book-title">Buku Omikuji</h2>
      <p className="omk-book-count">
        {stats.book === 0
          ? 'Tiap nomor yang kamu dapat menyala di sini, lengkap dengan kertas dan satu foto Eli.'
          : `${stats.book} dari 100 laci sudah kamu buka${stats.tied > 0 ? `, ${stats.tied} kertasnya terikat di tali` : ''}. ${pressWord()} yang menyala untuk membaca kertasnya lagi.`}
      </p>
      <div className="omk-cabinet" role="list" aria-label="Laci 1 sampai 100" style={{ backgroundImage: `url(${front})`, aspectRatio: `${W} / ${H}` }}>
        {CELLS.map(({ no, style, lit }) => {
          const e = byNo[no];
          return e ? (
            <div key={no} role="listitem" className="omk-cell is-found" style={{ ...style, ...lit, '--omk-tier': TIER_COLOURS[e.tier.id] }}>
              <button
                type="button"
                aria-label={`Nomor ${no}, ${e.tier.kanji} ${e.tier.name}`}
                aria-expanded={openNo === no}
                onClick={() => setOpenNo(openNo === no ? null : no)}
              />
            </div>
          ) : (
            <div key={no} role="listitem" className="omk-cell" style={style} aria-label={`Nomor ${no}, belum ditemukan`} />
          );
        })}
      </div>
      <div className="omk-book-side">
        {open && (
          <div className="omk-entry">
            {open.date ? (
              <>
                <p className="omk-entry-date">Kertasmu tanggal {shortDate.format(new Date(`${open.date}T12:00:00+07:00`))}</p>
                <Slip
                  key={open.no}
                  r={{ ...composeSlip(open.no, id, open.date), day: dayNumber(open.date), edition: editionFor(open.date) }}
                  photo={<DrawerPhoto no={open.no} />}
                  old
                />
              </>
            ) : (
              <>
                <MiniSlip label="Dari bukumu" no={open.no} tier={open.tier} arme={ARME_BY_NO[open.no]} />
                <DrawerPhoto no={open.no} />
              </>
            )}
          </div>
        )}
        {got.length > 0 && (
          <ul className="omk-badges">
            {got.map((b) => (
              <li key={b.id}><b>{b.name}</b>{b.desc}</li>
            ))}
          </ul>
        )}
        {stats.book > 0 && got.length < badges.length && (
          <p className="omk-badges-left">Lencana yang belum ketemu: {badges.filter((b) => !b.got).map((b) => b.name).join(', ')}.</p>
        )}
        {stats.facts > 0 && (
          <details className="omk-facts">
            <summary>{stats.facts} fakta Eli yang sudah terkumpul</summary>
            <ul>
              {stats.factIds.map((f) => FACTS[f]).filter(Boolean).map((f) => (
                <li key={f.id}><b>{f.name}</b><span>{factText(f.src)}</span></li>
              ))}
            </ul>
          </details>
        )}
      </div>
    </section>
  );
};

export default OmikujiBook;
