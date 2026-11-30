/**
 * Eli in a song's costume: the Lemari Eli layers of its Set Panggung,
 * stacked like the wardrobe stage does (commissioned illustrations).
 */
import React from 'react';
import { CANVAS_ASPECT, LEMARI_ITEMS, fullSrc } from '../../../data/lemari';
import { applySet, defaultOutfit, encodeOutfit, layersFor } from '../../../lib/lemari';

export const costumeOf = (set) => applySet(defaultOutfit(), set);

/** The set's background (a Lemari Latar), or null. */
export const backdropOf = (set) => {
  const bg = LEMARI_ITEMS.find((i) => i.id === costumeOf(set).bg);
  return bg ? fullSrc(bg.file) : null;
};

/** Lemari Eli with this costume on, for "Dandani Eli dengan kostum ini". */
export const lemariLinkFor = (set) => `/mini-games/lemari?o=${encodeURIComponent(encodeOutfit(costumeOf(set)))}`;

const CostumeFigure = React.forwardRef(({ set, className = '', style }, ref) => (
  <div ref={ref} aria-hidden="true" className={`relative ${className}`} style={{ aspectRatio: CANVAS_ASPECT, ...style }}>
    {layersFor(costumeOf(set))
      .filter(({ file }) => !file.startsWith('bg_'))
      .map(({ file, filter }) => (
        <img
          key={file}
          src={fullSrc(file)}
          alt=""
          draggable={false}
          className="absolute inset-0 h-full w-full object-contain"
          style={filter ? { filter } : undefined}
        />
      ))}
  </div>
));
CostumeFigure.displayName = 'CostumeFigure';

export default CostumeFigure;
