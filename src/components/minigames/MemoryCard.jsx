import React, { useEffect, useState } from 'react';

/** A card turns in 0.42 s (.mm-inner in memory.css); its face stays drawn while it turns back. */
const TURN_MS = 450;

/**
 * One card of Pasangkan Momen. Pure presentation: the board decides state.
 *
 * kind: 'photo' (default) | 'joker' | 'bomb' (Mode Tantangan).
 * spent: a used joker / exploded bomb — shown face up, faded, not clickable.
 * swapped: just moved by "papan gelisah" — brief highlight.
 *
 * A face-down card has nothing of its face in the page (no photo, no joker or
 * bomb class), and taps made by a script (untrusted clicks) do nothing, so a
 * snippet pasted in the console can't read the board and play it.
 */
const MemoryCard = React.forwardRef(function MemoryCard(
  { index, photo, kind = 'photo', faceUp, matched, justMatched, spent, swapped, hint, disabled, tabIndex, onFlip, onFocus },
  ref,
) {
  const what =
    kind === 'joker' ? 'Joker' : kind === 'bomb' ? 'Bom' : photo?.event ? photo.event : null;
  const label = spent
    ? `Kartu ${index + 1}, ${kind === 'bomb' ? 'bom sudah meledak' : 'joker sudah dipakai'}`
    : matched
    ? `Kartu ${index + 1}, cocok${what ? `: ${what}` : ''}`
    : faceUp
    ? `Kartu ${index + 1}, terbuka${what ? `: ${what}` : ''}`
    : `Kartu ${index + 1}, tertutup`;

  const up = faceUp || matched || spent;
  const [turning, setTurning] = useState(false); // face down, still turning back
  const [wasUp, setWasUp] = useState(up);
  if (up !== wasUp) {
    setWasUp(up);
    setTurning(!up);
  }
  useEffect(() => {
    if (!turning) return undefined;
    const t = setTimeout(() => setTurning(false), TURN_MS);
    return () => clearTimeout(t);
  }, [turning]);
  const shown = up || turning;

  const cls = [
    'mm-card',
    up && 'is-up',
    matched && 'is-matched',
    justMatched && 'is-just-matched',
    spent && 'is-spent',
    swapped && 'is-swapped',
    hint && 'is-hint',
    shown && kind !== 'photo' && `is-${kind}`,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <button
      ref={ref}
      type="button"
      role="gridcell"
      className={cls}
      aria-label={label}
      aria-disabled={disabled || matched || spent ? 'true' : undefined}
      tabIndex={tabIndex}
      onClick={(e) => {
        if (e.nativeEvent.isTrusted) onFlip(index);
      }}
      onFocus={() => onFocus(index)}
    >
      <span className="mm-inner">
        <span className="mm-face mm-back" aria-hidden="true">
          <span>A</span>
        </span>
        <span className="mm-face mm-front" aria-hidden="true">
          {shown && kind === 'photo' && photo && <img src={photo.webp} alt="" draggable="false" decoding="async" />}
          {shown && kind === 'joker' && (
            <img className="mm-joker-art" src="/minigames/joker-aprikot.svg" alt="" draggable="false" decoding="async" />
          )}
          {shown && kind === 'bomb' && (
            <span className="mm-special">
              <span className="mm-special-emoji">{spent ? '💥' : '💣'}</span>
              <b>Bom</b>
            </span>
          )}
          {matched && (
            <span className="mm-check">
              <i className="ri-check-line" />
            </span>
          )}
        </span>
      </span>
    </button>
  );
});

export default MemoryCard;
