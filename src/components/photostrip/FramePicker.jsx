/**
 * The bingkai picker for /photostrip and Foto Bareng: a row of frame
 * previews drawn on canvas (the frame, its logo, and its windows filled in),
 * plus the credit line for the chosen frame. The frames come from
 * src/data/photostripFrames.js.
 */

import React, { useEffect, useId, useRef, useState } from 'react';
import { drawFramePreview, loadFrameAssets } from '../../lib/photostripCompose';

const PREVIEW_HEIGHT = 108; // four frames fit across a 360 px phone
const WINDOW_FILL = '#E9DCC3'; // the photo windows in a preview: a quiet paper tone

export function FramePreview({ frame, height = PREVIEW_HEIGHT }) {
  const canvasRef = useRef(null);
  const [failed, setFailed] = useState(false);
  const [W, H] = frame.size;

  useEffect(() => {
    let cancelled = false;
    setFailed(false);
    loadFrameAssets(frame, { preview: true })
      .then((assets) => {
        if (!cancelled && canvasRef.current) drawFramePreview(canvasRef.current, frame, assets, height, WINDOW_FILL);
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
    };
  }, [frame, height]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="block rounded-md shadow-sm"
      style={{
        height,
        width: Math.round((height * W) / H),
        backgroundColor: failed ? 'var(--retro-bg-secondary)' : 'transparent',
      }}
    />
  );
}

export function FrameCredit({ frame, className = '' }) {
  const { name, url } = frame.credit;
  return (
    <p className={`text-[11px] text-center ${className}`} style={{ color: 'var(--retro-text-muted)' }}>
      Bingkai oleh{' '}
      {url ? (
        <a href={url} target="_blank" rel="noopener noreferrer" className="underline" style={{ color: 'var(--retro-text-secondary)' }}>
          {name}
        </a>
      ) : (
        <span style={{ color: 'var(--retro-text-secondary)' }}>{name}</span>
      )}
    </p>
  );
}

export default function FramePicker({ frames, selectedId, onSelect, label = 'Pilih bingkai' }) {
  const labelId = useId();
  return (
    <div className="flex flex-col items-center gap-2 w-full">
      <span id={labelId} className="text-xs" style={{ color: 'var(--retro-text-muted)' }}>{label}</span>
      {/* Scrolls sideways on a narrow phone; centred when everything fits. */}
      <div className="w-full overflow-x-auto">
        <div role="radiogroup" aria-labelledby={labelId} className="flex gap-1.5 w-max mx-auto px-1 pb-1">
          {frames.map((frame) => {
            const selected = frame.id === selectedId;
            return (
              <button
                key={frame.id}
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => onSelect(frame.id)}
                className="flex flex-col items-center gap-1.5 min-w-[64px] px-1.5 pt-1.5 pb-1 rounded-xl border-2 transition active:scale-95"
                style={{
                  borderColor: selected ? 'var(--retro-burgundy)' : 'transparent',
                  backgroundColor: selected ? 'var(--retro-bg-secondary)' : 'transparent',
                }}
              >
                <FramePreview frame={frame} />
                <span
                  className="max-w-[88px] text-[11px] font-medium leading-tight text-center"
                  style={{ color: selected ? 'var(--retro-burgundy)' : 'var(--retro-text-secondary)' }}
                >
                  {frame.name}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
