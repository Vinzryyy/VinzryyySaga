/** The way from the daily table to the paper for 2027: an invitation, and once that paper is open, the way back to it. */

import React from 'react';
import { Link } from 'react-router-dom';
import sprig from '../../assets/omikuji/ranting-mekar.webp';
import Kanji from './Kanji';
import { YEAR, YEAR_PATH } from '../../data/omikujiTahun';
import { branchWords, yearSlip } from '../../lib/omikujiTahun';

/** year: the visitor's own state (lib/omikujiTahun yearState). */
const YearLink = ({ year }) => {
  const r = year.opened ? yearSlip(year.no) : null;
  return (
    <Link to={YEAR_PATH} className={`omk-yearlink${r ? ' is-open' : ''}`}>
      {r ? <Kanji text={r.tier.kanji} /> : <img src={sprig} alt="" width="480" height="240" loading="lazy" decoding="async" />}
      <div>
        <h2>{r ? `Kertas ${YEAR} kamu: ${r.tier.name}` : `Cek keberuntunganmu di ${YEAR}`}</h2>
        <p>{r ? `${branchWords(r)[0]}.` : 'Dua belas bulan di satu ranting. Bulan mana yang terbaik buatmu?'}</p>
      </div>
      <span className="omk-pill">{r ? 'Lihat lagi' : 'Cek sekarang'}</span>
    </Link>
  );
};

export default YearLink;
