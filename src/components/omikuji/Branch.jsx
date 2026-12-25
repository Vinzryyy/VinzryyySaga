/**
 * The apricot branch on the paper for 2027: twelve blossoms, one per month,
 * January at the cut end. Each is as far open as the paper says and can be
 * picked to read that month's superstition.
 *
 * The branch and its blossoms were rendered in Blender on one sheet: seven
 * steps from bud to full bloom (columns) for each month (rows), so opening is
 * only a walk along the row (omikuji.css .omk-bloom).
 */

import React from 'react';
import { BLOOM_NAMES } from '../../data/omikujiTahun';
import { SPOTS } from './branchSpots';
import { OMEN_PICTURES } from './omenPictures';

/** picked: the month being read. opening: the blossoms open one after another. */
const Branch = ({ months, best, picked, onPick, opening = false }) => (
  <div className={`omk-branch${opening ? ' is-opening' : ''}`} role="group" aria-label="Dua belas bulan di ranting 2027">
    <span className="omk-twig" />
    {months.map((m, i) => (
      <button
        key={m.name}
        type="button"
        className={`omk-bloom is-${['bud', 'half', 'full'][m.bloom]}${i === best ? ' is-best' : ''}`}
        style={{ '--i': i, '--x': SPOTS[i][0], '--y': SPOTS[i][1] }}
        aria-pressed={i === picked}
        aria-label={`${m.name}, ${BLOOM_NAMES[m.bloom]}${i === best ? ', bulan mujurmu' : ''}`}
        onClick={() => onPick(i)}
      >
        <span>{m.name.slice(0, 3)}</span>
      </button>
    ))}
  </div>
);

/** The two pictures and the first month's figure, fetched while the drawer is still closed. */
export const BranchAhead = ({ omen }) => (
  <div>
    <span className="omk-twig" />
    <span className="omk-bloom" />
    <img src={OMEN_PICTURES[omen]} alt="" />
  </div>
);

export default Branch;
