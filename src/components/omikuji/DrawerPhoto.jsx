/**
 * The photo of Eli that lies in a drawer: one per number, always the same
 * one, from the Armeniaca archive. A print with its credit under it, never
 * cropped; a tap opens it full screen in the site's own viewer.
 */

import React from 'react';
import { useLightbox } from '../../context/LightboxContext';
import { photoOf } from '../../data/omikujiPhotos';

const longDate = new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Jakarta' });
const SIZES = '(min-width: 1180px) 460px, (min-width: 900px) 330px, 72vw';
const altOf = (p) => `Eli${p.event ? ` di ${p.event}` : ''}, ${longDate.format(new Date(`${p.date}T12:00:00+07:00`))}`;

/** The same photo for the site's full-screen viewer (context/LightboxContext). */
export const viewerImage = (no) => {
  const p = photoOf(no);
  return { id: `omikuji-${no}`, url: p.url, avifSrcSet: p.sets?.[0], webpSrcSet: p.sets?.[1], date: p.date, title: p.event || `Foto Eli di laci ${no}`, alt: altOf(p) };
};

/** Only the picture: also used to fetch it while the drawer is still closed. */
export const DrawerPicture = ({ no }) => {
  const p = photoOf(no);
  return p && (
    <picture>
      {p.sets && <source type="image/avif" srcSet={p.sets[0]} sizes={SIZES} />}
      <img src={p.url} srcSet={p.sets?.[1]} sizes={p.sets ? SIZES : undefined} width={p.w} height={p.h} alt={altOf(p)} decoding="async" />
    </picture>
  );
};

const DrawerPhoto = ({ no, fresh = false }) => {
  const { open } = useLightbox();
  const p = photoOf(no);
  if (!p) return null;
  return (
    <figure className={`omk-photo${p.flat ? ' is-flat' : ''}${fresh ? ' is-fresh' : ''}`} style={{ '--ratio': p.w / p.h }}>
      <button
        type="button"
        aria-label={`Perbesar foto Eli di laci ${no}`}
        onClick={() => open([viewerImage(no)])}
      >
        <DrawerPicture no={no} />
        <i className="ri-zoom-in-line" aria-hidden="true" />
      </button>
      <figcaption>
        <b>Foto Eli di laci {no}</b>
        {p.event && `${p.event}. `}Dari arsip Armeniaca, {longDate.format(new Date(`${p.date}T12:00:00+07:00`))}.
      </figcaption>
    </figure>
  );
};

export default DrawerPhoto;
