/**
 * The paper for 2027: the rank, the branch with its twelve months, then what
 * Arme says about the year. Same washi and border as the daily slip
 * (Slip.jsx); all text is real text.
 */

import React, { useRef, useState } from 'react';
import Branch from './Branch';
import Kanji from './Kanji';
import { isCalm } from './OmikujiStage';
import { Ladder, Stamp } from './Slip';
import { play } from './sounds';
import { pressWord } from './useShaking';
import { BLOOM_NAMES, PLAN_LABELS, YEAR } from '../../data/omikujiTahun';
import { branchWords } from '../../lib/omikujiTahun';

/** How to read the branch, and that it can be touched. */
const howTo = ({ best, months }) => {
  if (best !== null) return 'Makin mekar, makin bagus.';
  return months[0].bloom ? 'Dua belas bunga, dua belas pesan.' : 'Kamu yang tentukan mana yang mekar duluan.';
};
const STAMP = { stamp: String(YEAR), stampSub: 'Setahun' };

/** month: the one that is open to read first. photo: the drawer's photo of Eli, lying on the paper on a small screen. */
export const YearSlip = ({ ref, r, month, unfold = false, leaving = false, photo = null }) => {
  const [picked, setPicked] = useState(month);
  const said = useRef(null);
  const { tier, months } = r;
  const m = months[picked];
  const [head] = branchWords(r);
  const cls = ['omk-slip is-year', unfold && 'is-unfold', leaving && 'is-folding'].filter(Boolean).join(' ');
  return (
    <article ref={ref} tabIndex={-1} className={cls} aria-label={`Kertas ${YEAR} nomor ${r.no}: ${tier.kanji}, ${tier.name}`}>
      <div className="omk-band">
        <Stamp edition={STAMP} />
        <div className="omk-rank">
          <Kanji text={tier.kanji} className={`omk-kanji is-${[...tier.kanji].length}`} />
          <div>
            <p className="omk-no">Kertas nomor {r.no}</p>
            <h2 className="omk-name">{tier.name}</h2>
            <p className="omk-no">{tier.read}</p>
          </div>
        </div>
        <Ladder tier={tier} />
      </div>
      <div className="omk-band omk-year">
        <h3>{head}</h3>
        <p><span>{howTo(r)}</span> <span>{pressWord()} bulannya.</span></p>
        <Branch
          months={months}
          best={r.best}
          picked={picked}
          opening={unfold}
          onPick={(i) => {
            setPicked(i);
            play('bloom', [i, months[i].bloom]);
            // on a short screen the words may lie under the button at the bottom edge
            requestAnimationFrame(() => said.current?.scrollIntoView?.({ block: 'nearest', behavior: isCalm() ? 'auto' : 'smooth' }));
          }}
        />
        <p ref={said} className="omk-month" aria-live="polite">
          <b>{m.name}, {BLOOM_NAMES[m.bloom]}</b>
          {m.line}
          {m.date && <small><i className="ri-calendar-event-line" aria-hidden="true" />{m.date}</small>}
        </p>
      </div>
      {photo && <div className="omk-band">{photo}</div>}
      <div className="omk-band">
        <div className="omk-arme">
          <p><span>Kata Arme</span>{r.arme}</p>
          <img src={`/omikuji/arme/${tier.sticker}.webp`} alt="" width="78" height="78" />
        </div>
        <dl className="omk-lines">
          {Object.entries(PLAN_LABELS).map(([k, label]) => (
            <React.Fragment key={k}>
              <dt>{label}</dt>
              <dd>{r.plans[k]}</dd>
            </React.Fragment>
          ))}
          <dt>Lagu</dt>
          <dd>{r.song.title}{r.song.rare && <small> (jarang dibawakan)</small>}</dd>
        </dl>
        <p className="omk-note">Kata Arme, bukan kata Eli. Bukan ramalan, cuma karya penggemar.</p>
      </div>
    </article>
  );
};

export default YearSlip;
