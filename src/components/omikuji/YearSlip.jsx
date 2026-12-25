/**
 * The paper for 2027: the rank, the branch with its twelve months, the
 * superstition of the month being read, then what Arme says about the year.
 * Same washi and border as the daily slip (Slip.jsx); all text is real text.
 */

import React, { useEffect, useRef, useState } from 'react';
import Branch from './Branch';
import Kanji from './Kanji';
import { isCalm } from './OmikujiStage';
import { OMEN_PICTURES } from './omenPictures';
import { Ladder, Stamp } from './Slip';
import { play } from './sounds';
import { pressWord } from './useShaking';
import { BLOOM_NAMES, TIP_LABELS, YEAR } from '../../data/omikujiTahun';
import { branchWords } from '../../lib/omikujiTahun';

/** How to read the branch, and that it can be touched. */
const howTo = ({ best, months }) => {
  if (best !== null) return 'Makin mekar, makin mujur.';
  return months[0].bloom ? 'Dua belas bunga, dua belas takhayul.' : 'Kamu yang tentukan mana yang mekar duluan.';
};
const STAMP = { stamp: String(YEAR), stampSub: 'Setahun' };

/** One month at a time: its figure, what people say, and Arme's answer a beat later. */
const Omen = ({ ref, months, picked, onPick }) => {
  const m = months[picked];
  const turn = (step, icon) => {
    const to = (picked + step) % 12;
    return <button type="button" onClick={() => onPick(to)} aria-label={`Ke ${months[to].name}`}><i className={icon} aria-hidden="true" /></button>;
  };
  return (
    <div ref={ref} className="omk-month">
      {turn(11, 'ri-arrow-left-s-line')}
      {turn(1, 'ri-arrow-right-s-line')}
      <div aria-live="polite">
        <p className="omk-when">{m.name}, {BLOOM_NAMES[m.bloom]}</p>
        <div key={picked} className="omk-omen">
          <img src={OMEN_PICTURES[m.omen]} alt="" width="400" height="400" />
          <p><b>{m.sign}</b>{m.belief}</p>
          <p className="omk-end"><span>Kata Arme,</span> “{m.end}”</p>
          {m.date && <p className="omk-date"><i className="ri-calendar-event-line" aria-hidden="true" />{m.date}</p>}
        </div>
      </div>
    </div>
  );
};

/** month: the one that is open to read first. photo: the drawer's photo of Eli, lying on the paper on a small screen. */
export const YearSlip = ({ ref, r, month, unfold = false, leaving = false, photo = null }) => {
  const [picked, setPicked] = useState(month);
  const said = useRef(null);
  const { tier, months } = r;
  const [head] = branchWords(r);
  const pick = (i) => {
    setPicked(i);
    play('bloom', [i, months[i].bloom]);
    // on a short screen the words may lie under the button at the bottom edge
    requestAnimationFrame(() => said.current?.scrollIntoView?.({ block: 'nearest', behavior: isCalm() ? 'auto' : 'smooth' }));
  };
  // on a short screen, once the branch is open: up to the first month, unless the visitor is already scrolling
  useEffect(() => {
    if (!unfold || isCalm()) return undefined;
    const from = window.scrollY;
    const t = setTimeout(() => {
      if (Math.abs(window.scrollY - from) < 8) said.current?.scrollIntoView?.({ block: 'nearest', behavior: 'smooth' });
    }, 2350);
    return () => clearTimeout(t);
  }, [unfold]);
  // the other figures, so each one is there as soon as its month is picked
  useEffect(() => {
    months.forEach((m) => { new Image().src = OMEN_PICTURES[m.omen]; });
  }, [months]);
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
          onPick={pick}
        />
        <Omen ref={said} months={months} picked={picked} onPick={pick} />
      </div>
      {photo && <div className="omk-band">{photo}</div>}
      <div className="omk-band">
        <div className="omk-arme">
          <p><span>Kata Arme soal {YEAR}</span>{r.arme}</p>
          <img src={`/omikuji/arme/${tier.sticker}.webp`} alt="" width="78" height="78" />
        </div>
        <dl className="omk-lines">
          {Object.entries(TIP_LABELS).map(([k, label]) => (
            <React.Fragment key={k}>
              <dt>{label}</dt>
              <dd>{r.tips[k]}</dd>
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
