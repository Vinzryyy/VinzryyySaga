/**
 * Saving and sharing a strip or a single photo from /photostrip and
 * /photostrip/bareng. Browser only.
 *
 * Both reach navigator.share without an await first: mobile browsers only
 * allow it while the tap that asked for it is being handled. So the Blob is
 * made before the tap, never inside the handler.
 */

const fileOf = (blob, filename) => new File([blob], filename, { type: blob.type || 'image/jpeg' });

/**
 * Saves the image. On iPhone and iPad that goes through the share sheet
 * ("Simpan Gambar"), the only way into Photos; a download there lands in
 * Files. `url` is the Blob's object URL when the caller already has one.
 */
export function saveImage({ blob, url, filename, title, ios }) {
  if (ios) {
    const file = fileOf(blob, filename);
    if (navigator.canShare?.({ files: [file] })) {
      navigator.share({ files: [file], title }).catch(() => {});
      return;
    }
  }
  const href = url ?? URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = href;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  // The download has its own copy by then; an object URL made here is ours to free.
  if (!url) setTimeout(() => URL.revokeObjectURL(href), 60_000);
}

/** The share sheet with the image, or with `pageLink` where files can't be shared. */
export function shareImage({ blob, filename, title, pageLink }) {
  if (typeof navigator.share !== 'function') return;
  const file = fileOf(blob, filename);
  const shared = navigator.canShare?.({ files: [file] })
    ? navigator.share({ title, files: [file] })
    : navigator.share({ title, url: pageLink });
  shared.catch((e) => {
    if (e.name !== 'AbortError') console.warn('Share failed', e);
  });
}
