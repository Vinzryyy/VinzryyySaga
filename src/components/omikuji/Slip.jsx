/**
 * The paper itself: rank, the day's superstition with its ending, Arme's
 * line, the three fan-life lines, the pantun and the three finds, on washi
 * with a double vermilion border. All text is real text. Also the small slip
 * used by "Tarik bareng" and by the book.
 */

import React, { useState } from 'react';
import { sfx } from '../../lib/gameSfx';
import Kanji from './Kanji';
import { OMEN_PICTURES } from './omenPictures';
import { LADDER, LINE_LABELS, LIVE_HOURS_TOTAL, TIERS } from '../../data/omikuji';

const LINE_KEYS = ['tiket', 'nonton', 'oshi'];
const stampDay = new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', timeZone: 'Asia/Jakarta' });
const hourText = (h) => (h.late ? 'lewat tengah malam' : `${h.h}.00-an`);
/** "… · live IDN, 2 Jun 2026" in the data reads "… (live IDN, 2 Jun 2026)" on the page. */
export const factText = (src) => src.replace(/ · (.+)$/, ' ($1)');
const PETAL = 'M0 -2.6 C -14 -7.8 -13 -25.4 -1.8 -25.2 Q 0 -22.9 1.8 -25.2 C 13 -25.4 14 -7.8 0 -2.6Z';

/** The date in a blossom ring, like a temple's stamp. A dated edition stamps its own sign. */
export const Stamp = ({ date, edition }) => (
  <svg className="omk-stamp" viewBox="-50 -50 100 100" aria-hidden="true">
    <circle r="46" />
    {edition ? (
      <>
        <circle r="40.5" className="is-thin" />
        <text y={edition.stamp.length > 2 ? 6 : 9} fontSize={edition.stamp.length > 2 ? 27 : 38} className="is-big">{edition.stamp}</text>
        <text y="26" fontSize="11">{edition.stampSub[0] + edition.stampSub.slice(1).toLowerCase()}</text>
      </>
    ) : (
      <>
        <g transform="translate(0 -7)">{[0, 72, 144, 216, 288].map((a) => <path key={a} d={PETAL} transform={`rotate(${a})`} />)}</g>
        <text y="33" fontSize="13">{stampDay.format(new Date(`${date}T12:00:00+07:00`))}</text>
      </>
    )}
  </svg>
);

export const Ladder = ({ tier }) => (
  <p className="omk-ladder" aria-hidden="true">
    {[...LADDER].reverse().map((id) => (
      <span key={id} lang="ja" className={id === tier.id ? 'is-on' : undefined}>{TIERS[id].kanji}</span>
    ))}
    {tier.offLadder && <small>di luar tangga</small>}
  </p>
);

/** What happens, what people say about it, and Arme's answer a beat later. */
export const Omen = ({ id, sign, belief, end }) => (
  <div className="omk-omen">
    <img src={OMEN_PICTURES[id]} alt="" width="400" height="400" />
    <p><b>{sign}</b>{belief}.</p>
    <p className="omk-end"><span>Kata Arme,</span> “{end}”</p>
  </div>
);

/** `photo`: the drawer's photo of Eli, lying on the paper (small screens and the book; on a wide screen it lies beside it). `old`: a paper of another day, from the book. */
export const Slip = ({ ref, r, ribbon = false, unfold = false, leaving = null, firstOfYear = false, photo = null, old = false }) => {
  const [cakep, setCakep] = useState(false);
  const mermaid = r.slip.special === 'mermaid';
  const { edition, tier } = r;
  const cls = ['omk-slip', mermaid && 'is-mermaid', unfold && 'is-unfold', leaving && 'is-folding'].filter(Boolean).join(' ');
  return (
    <article ref={ref} tabIndex={-1} className={cls} aria-label={`Kertas omikuji nomor ${r.no}: ${tier.kanji}, ${tier.name}`}>
      {ribbon && <span className="omk-ribbon" aria-hidden="true" />}
      <div className="omk-band">
        <Stamp date={r.date} edition={edition} />
        <div className="omk-rank">
          <Kanji text={tier.kanji} className={`omk-kanji is-${[...tier.kanji].length}`} />
          <div>
            <p className="omk-no">Nomor {r.no} dari 100</p>
            <h2 className="omk-name">{tier.name}</h2>
            <p className="omk-no">{tier.read}</p>
          </div>
        </div>
        <Ladder tier={tier} />
        {mermaid && <p className="omk-remark is-mermaid">Edisi Putri Duyung, cuma satu di antara seratus</p>}
        {tier.rare && !mermaid && <p className="omk-remark">Kertas langka</p>}
        {ribbon && <p className="omk-remark is-ribbon">Pita lembayung titipan Arme dari kemarin</p>}
        {firstOfYear && <p className="omk-remark">Kertas pertamamu di 2027</p>}
        {edition && <p className="omk-remark">{edition.note.replace(' · ', '. ')}</p>}
      </div>
      {photo && <div className="omk-band">{photo}</div>}
      <div className="omk-band omk-daily">
        <h3>Takhayul hari {old ? 'itu' : 'ini'}</h3>
        <Omen {...r.omen} />
      </div>
      <div className="omk-band">
        <div className="omk-arme">
          <p><span>Kata Arme{old ? '' : ' soal hari ini'}</span>{r.slip.arme}</p>
          <img src={`/omikuji/arme/${tier.sticker}.webp`} alt="" width="78" height="78" />
        </div>
        <dl className="omk-lines">
          {LINE_KEYS.map((k, i) => (
            <React.Fragment key={k}>
              <dt>{LINE_LABELS[k]}</dt>
              <dd>{r.lines[i]}</dd>
            </React.Fragment>
          ))}
        </dl>
        <div className="omk-pantun">
          <p>
            {r.pantun[0]}
            {cakep && <><br />{r.pantun[1]}</>}
          </p>
          {!cakep && (
            <button type="button" onClick={() => { setCakep(true); sfx('flip'); }}>Cakep!</button>
          )}
        </div>
      </div>
      <div className="omk-band">
        <dl className="omk-lines">
          <dt>Lagu</dt>
          <dd>{r.song.title}{r.song.rare && <small> (jarang dibawakan)</small>}</dd>
          <dt>Benda</dt>
          <dd>{r.item.name}<small className="omk-fact">{factText(r.item.src)}</small></dd>
          <dt>Jam live</dt>
          <dd>{hourText(r.hour)}, <small>{r.hour.n} dari {LIVE_HOURS_TOTAL} live Eli</small></dd>
        </dl>
        <details className="omk-srcs">
          <summary>Dari mana datanya?</summary>
          <p>
            {r.song.title} {r.song.rare ? 'baru' : 'sudah'} {r.song.count} kali dibawakan Eli menurut log show Armeniaca
            {r.song.rare ? ', makanya langka.' : '.'}
          </p>
          <p>
            Eli {r.hour.n} kali memulai live IDN {r.hour.late ? 'lewat tengah malam' : `sekitar pukul ${r.hour.h}.00`}, dari {LIVE_HOURS_TOTAL} live IDN
            yang tercatat jamnya. Ini catatan, bukan jadwal.
          </p>
          <p>Benda di tiap kertas diambil dari hal yang Eli ceritakan sendiri di live, dicek ke rekamannya.</p>
        </details>
        <p className="omk-note">Kata Arme, bukan kata Eli. Bukan ramalan, cuma karya penggemar.</p>
      </div>
    </article>
  );
};

export const MiniSlip = ({ label, no, tier, arme }) => (
  <div className="omk-mini">
    <span className="omk-mini-label">{label}</span>
    <Kanji text={tier.kanji} className="omk-mini-kanji" />
    <span className="omk-mini-name">{tier.name}, nomor {no}</span>
    <span className="omk-mini-arme">{arme}</span>
  </div>
);
