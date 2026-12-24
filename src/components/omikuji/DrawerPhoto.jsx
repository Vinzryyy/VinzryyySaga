/** The photo of Eli that lies in a drawer: one per number, always the same one, from the Armeniaca archive. */

import React from 'react';
import { photoOf } from '../../data/omikujiPhotos';

const longDate = new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Jakarta' });
const SIZES = '(min-width: 900px) 330px, 80vw';

const DrawerPhoto = ({ no }) => {
  const p = photoOf(no);
  if (!p) return null;
  const when = longDate.format(new Date(`${p.date}T12:00:00+07:00`));
  return (
    <figure className="omk-photo">
      <picture>
        {p.sets && <source type="image/avif" srcSet={p.sets[0]} sizes={SIZES} />}
        <img
          src={p.url}
          srcSet={p.sets?.[1]}
          sizes={p.sets ? SIZES : undefined}
          width={p.w}
          height={p.h}
          alt={`Eli${p.event ? ` di ${p.event}` : ''}, ${when}`}
          loading="lazy"
          decoding="async"
        />
      </picture>
      <figcaption>
        <b>Foto Eli di laci {no}</b>
        {p.event && `${p.event}. `}Dari arsip Armeniaca, {when}.
      </figcaption>
    </figure>
  );
};

export default DrawerPhoto;
