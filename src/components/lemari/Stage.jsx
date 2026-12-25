import React from 'react';
import { BASE_LAYERS, CANVAS_ASPECT, fullSrc } from '../../data/lemari';
import { layersFor } from '../../lib/lemari';

/**
 * The stacked figure. `animate` fades a layer in when it changes; `skip`
 * leaves one layer out (the background, when it is drawn wide); `src` picks
 * the size of the files, `wajah` is drawn on her face.
 */
const Stage = ({ outfit, className = '', animate = true, skip = null, src = fullSrc, wajah = null }) => (
  <div className={`relative ${className}`} style={{ aspectRatio: CANVAS_ASPECT }}>
    {layersFor(outfit).filter((l) => l.file !== skip).map(({ file, filter }) => (
      <React.Fragment key={file}>
        <img
          src={src(file)}
          alt=""
          fetchPriority={animate ? 'high' : undefined}
          draggable="false"
          style={filter ? { filter } : undefined}
          className={`absolute inset-0 h-full w-full select-none object-contain transition-[filter] duration-300 ${animate ? 'motion-safe:animate-[lemari-in_220ms_ease-out]' : ''}`}
        />
        {Object.values(BASE_LAYERS).includes(file) && wajah}
      </React.Fragment>
    ))}
  </div>
);

export default Stage;
