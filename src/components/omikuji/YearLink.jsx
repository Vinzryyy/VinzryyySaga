/** The way from the daily table to the paper for 2027: an invitation, and once that paper is open, the way back to it. */

import React from 'react';
import { Link } from 'react-router-dom';
import Kanji from './Kanji';
import { OMEN_PICTURES } from './omenPictures';
import { YEAR, YEAR_PATH } from '../../data/omikujiTahun';
import { branchWords, yearSlip } from '../../lib/omikujiTahun';

/** year: the visitor's own state (lib/omikujiTahun yearState). */
const YearLink = ({ year }) => {
  const r = year.opened ? yearSlip(year.no) : null;
  return (
    <Link to={YEAR_PATH} className={`omk-yearlink${r ? ' is-open' : ''}`}>
      {r ? <Kanji text={r.tier.kanji} /> : <span className="omk-trio" aria-hidden="true">{['clover', 'cat', 'gecko'].map((id) => <img key={id} src={OMEN_PICTURES[id]} alt="" width="400" height="400" loading="lazy" decoding="async" />)}</span>}
      <div>
        <h2>{r ? `Kertas ${YEAR} kamu: ${r.tier.name}` : `Cek keberuntunganmu di ${YEAR}`}</h2>
        <p>{r ? `${branchWords(r)[0]}.` : 'Menurut takhayul, tapi jangan dipercaya. Kapan bulan mujurmu?'}</p>
      </div>
      <span className="omk-pill">{r ? 'Lihat lagi' : 'Cek sekarang'}</span>
    </Link>
  );
};

export default YearLink;
