/**
 * A rank in mincho strokes. Android has no mincho font and would show these
 * in plain sans, so the strokes come from one small picture (eight glyphs in
 * a row); the characters themselves stay in the page as text.
 */

import React from 'react';
import { RANK_GLYPHS } from '../../lib/omikujiCard';

const Kanji = ({ text, className = '' }) => (
  <span className={`omk-glyphs ${className}`} lang="ja">
    {[...text].map((c, i) => <i key={i} style={{ '--g': RANK_GLYPHS.indexOf(c) }}>{c}</i>)}
  </span>
);

export default Kanji;
