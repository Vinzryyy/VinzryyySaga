/**
 * The two share buttons under an arcade result:
 *   - "Bagikan": text + link (navigator.share, else copied). The default,
 *     because WhatsApp keeps the link only when text goes with it.
 *   - "Kartu Story": a 9:16 image (lib/storyCard), drawn as soon as the
 *     result shows so the tap can share it straight away (mobile browsers
 *     refuse navigator.share after an await). Where files can't be shared
 *     the card downloads and also opens in a preview, because in-app
 *     browsers (Instagram, TikTok, WhatsApp) often drop downloads silently:
 *     a long press on the preview saves it there.
 * Plus the small notes that follow a daily game: buah earned and the streak.
 */

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import { canvasToBlob, drawStoryCard, shareOrDownload } from '../../lib/storyCard';
import { GAME_BUAH_PER_DAY } from '../../lib/gameRewards';
import { BUAH_CAP } from '../../lib/petikanStorage';

const btnLight = 'inline-flex min-h-[44px] items-center px-5 py-2 rounded-full text-sm font-bold border';

/**
 * `story` is a spec for lib/storyCard's standard card. A game with its own
 * card layout passes `drawCard` (→ Promise<canvas or Blob>) plus a `cardKey` that
 * changes whenever the card would. `onShare('text' | 'card')` runs on
 * every tap, for a game that counts its shares.
 */
export const ResultShare = ({ text, story, drawCard, cardKey, filename, title, dark = false, onShare }) => {
  const [state, setState] = useState(null);
  const [ready, setReady] = useState(false);
  const blobRef = useRef(null);
  const drawRef = useRef(drawCard);
  useEffect(() => {
    drawRef.current = drawCard;
  });
  const storyKey = drawCard ? `custom:${cardKey || ''}` : story ? JSON.stringify(story) : '';
  const hasCard = Boolean(drawCard || story);

  useEffect(() => {
    if (!storyKey) return undefined;
    let alive = true;
    blobRef.current = null;
    setReady(false);
    const draw = storyKey.startsWith('custom:') ? drawRef.current() : drawStoryCard(JSON.parse(storyKey));
    draw
      .then((card) => (card instanceof Blob ? card : canvasToBlob(card)))
      .then((blob) => {
        if (!alive) return;
        blobRef.current = blob;
        setReady(true);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [storyKey]);

  const shareText = () => {
    onShare?.('text');
    if (navigator.share) {
      navigator.share({ text }).catch(() => {});
      return;
    }
    navigator.clipboard?.writeText(text).then(() => setState('copied'), () => setState('failed'));
  };

  const [preview, setPreview] = useState(null);
  useEffect(() => (preview ? () => URL.revokeObjectURL(preview) : undefined), [preview]);
  const closePreview = useCallback(() => setPreview(null), []);

  const shareCard = () => {
    if (!blobRef.current) return;
    onShare?.('card');
    if (shareOrDownload(blobRef.current, filename, title) === 'downloaded') {
      setState('saved');
      setPreview(URL.createObjectURL(blobRef.current));
    }
  };

  const tone = dark
    ? 'border-[color:var(--retro-cream)]/40 text-[color:var(--retro-cream)] hover:border-[color:var(--retro-cream)]'
    : 'border-[color:var(--retro-brown-dark)]/20 text-[color:var(--retro-text-primary)] hover:border-[color:var(--retro-burgundy)]/40';

  return (
    <>
      <button type="button" onClick={shareText} className={`${btnLight} ${tone}`}>
        <i className="ri-share-forward-line mr-1.5" />
        {state === 'copied' ? 'Tersalin!' : state === 'failed' ? 'Gagal menyalin' : 'Bagikan'}
      </button>
      {hasCard && (
        <button type="button" onClick={shareCard} disabled={!ready} className={`${btnLight} ${tone} disabled:opacity-50`}>
          <i className="ri-image-line mr-1.5" />
          {state === 'saved' ? 'Tersimpan' : ready ? 'Kartu Story' : 'Menyiapkan…'}
        </button>
      )}
      {preview && <CardPreview src={preview} title={title} onClose={closePreview} />}
    </>
  );
};

/**
 * The saved card, full size, for browsers where the download may not land.
 * Portaled to <body>: a game page can sit in a transformed or isolated
 * wrapper that would trap a fixed overlay under the navbar.
 */
const CardPreview = ({ src, title, onClose }) => {
  const closeRef = useRef(null);
  useEffect(() => {
    closeRef.current?.focus();
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title || 'Kartu Story'}
      onClick={(e) => e.target === e.currentTarget && onClose()}
      className="fixed inset-0 z-[10000] grid place-items-center bg-black/80 p-4"
    >
      <div className="grid max-h-full justify-items-center gap-3">
        <img src={src} alt={title || 'Kartu Story'} className="max-h-[72vh] max-w-full rounded-xl shadow-2xl" />
        <p className="max-w-[34ch] text-center text-sm text-white/85">
          Kartunya sudah diunduh. Kalau tidak muncul di galeri, tekan lama gambarnya lalu pilih simpan.
        </p>
        <button ref={closeRef} type="button" onClick={onClose} className={`${btnLight} border-white/50 text-white`}>
          Tutup
        </button>
      </div>
    </div>,
    document.body,
  );
};

/** What a game's buah claim (lib/gameRewards) means, in one line. */
export const BuahNote = ({ claim, dark = false }) => {
  if (!claim || claim.reason === 'unknown') return null;
  const tone = dark ? 'text-[color:var(--retro-cream)]/90' : 'text-[color:var(--retro-text-secondary)]';
  const link = (
    <Link to="/armepack" className="font-bold underline">
      ArmePack
    </Link>
  );
  let body = null;
  if (claim.added > 0) {
    body = (
      <>
        <b>+{claim.added} 🍑 buah</b> untuk petikan ekstra di {link}.
        {claim.reason === 'partial' && ' Sisanya terbuang karena batas hari ini atau dompet sudah penuh.'}
      </>
    );
  } else if (claim.reason === 'full') {
    body = <>Dompet buah penuh ({BUAH_CAP}). Pakai dulu di {link}; buah dari game ini menunggu sampai ada tempat.</>;
  } else if (claim.reason === 'daily-max') {
    body = <>Buah dari arcade hari ini sudah maksimal ({GAME_BUAH_PER_DAY}). Besok bisa lagi.</>;
  } else if (claim.reason === 'already') {
    body = <>Buah dari game ini sudah diambil hari ini.</>;
  }
  return body ? <p className={`mt-4 text-sm ${tone}`}>{body}</p> : null;
};

/** "Streak arcade: N hari" after a daily item is finished. */
export const StreakNote = ({ streak, dark = false }) => {
  if (!streak || !streak.current) return null;
  const tone = dark ? 'text-[color:var(--retro-cream)]/90' : 'text-[color:var(--retro-text-secondary)]';
  return (
    <p className={`mt-2 text-sm ${tone}`}>
      <i className="ri-fire-line mr-1" />
      Streak arcade: <b>{streak.current} hari</b>
      {streak.milestone ? ` · ${streak.milestone} hari berturut-turut!` : ''}{' '}
      <Link to="/mini-games" className="underline">lihat</Link>
    </p>
  );
};
