/**
 * The omikuji box, mid-shake: a picture of the very box that stands on the
 * game's table (stage/stage.js), for the home page's daily invitation.
 * Decorative: whatever stands beside it already names the game.
 */

import React from 'react';
import box from '../../assets/omikuji/box-tilted.webp';

const OmikujiBox = ({ className = '' }) => <img src={box} alt="" width="400" height="639" decoding="async" className={className} />;

export default OmikujiBox;
