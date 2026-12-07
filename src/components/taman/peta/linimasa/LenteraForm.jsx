/**
 * Pop-up menulis harapan di Lentera Harapan (#WhenThePetalsFall). Muncul saat
 * pemain menekan E di dai lentera teras Senja dan masih punya lentera. Pesan
 * disimpan di perangkat ini (lenteraHarapan.js), lalu lenteranya terbang
 * membawa tulisan itu ke langit senja. Hanya kalau pemain mencentang
 * persetujuan (tidak tercentang dari awal), harapannya juga dikirim ke
 * antrean petal book (lib/lenteraBook.js) untuk dibaca admin.
 */
import { useEffect, useRef, useState } from 'react';
import { MSG_MAX, availableOf } from './lenteraHarapan';
import { NAME_MAX, sendWishToBook, validateWish } from '../../../../lib/lenteraBook';

export default function LenteraForm({ onRelease, onClose }) {
  const [msg, setMsg] = useState('');
  const [toBook, setToBook] = useState(false);
  const [name, setName] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const area = useRef(null);
  useEffect(() => {
    area.current?.focus();
    const onKey = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [onClose]);
  const left = availableOf();
  const submit = async (e) => {
    e.preventDefault();
    if (!toBook) {
      onRelease(msg);
      return;
    }
    const { wish, error: bad } = validateWish({ name, msg });
    if (bad) {
      setError(bad);
      return;
    }
    setSending(true);
    setError('');
    try {
      await sendWishToBook(wish);
      onRelease(msg, { book: true });
    } catch (err) {
      setError(`${err.message} Hapus centangnya untuk melepas lentera tanpa mengirim.`);
      setSending(false);
    }
  };
  return (
    <div
      className="absolute inset-0 z-[60] flex items-center justify-center bg-black/55 backdrop-blur-sm p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="lentera-title"
    >
      <form
        onSubmit={submit}
        onClick={(e) => e.stopPropagation()}
        // Ketik di sini: jangan sampai WASD/E/B ikut ditangkap mode jalan.
        onKeyDown={(e) => e.stopPropagation()}
        className="relative w-full max-w-md rounded-2xl bg-gradient-to-b from-[#fbe9ec] to-[#f6dccb] text-[#4a2a34] shadow-2xl ring-1 ring-black/10 p-6"
      >
        <p className="text-[10px] font-black uppercase tracking-[0.3em] text-[#b04a68]/80">#WhenThePetalsFall</p>
        <h2 id="lentera-title" className="mt-1 text-xl font-semibold" style={{ fontFamily: '"Fraunces Variable", Georgia, serif' }}>
          Lentera Harapan
        </h2>
        <p className="mt-1 text-sm opacity-75">
          Tulis harapanmu untuk lembaran baru Eli. Lenteranya akan terbang ke langit senja dan tetap menyala di sana.
        </p>
        <label htmlFor="lentera-msg" className="sr-only">
          Harapan untuk Eli
        </label>
        <textarea
          id="lentera-msg"
          ref={area}
          value={msg}
          maxLength={MSG_MAX}
          onChange={(e) => setMsg(e.target.value)}
          rows={4}
          placeholder="Semoga…"
          className="mt-4 w-full resize-none rounded-xl bg-white/70 ring-1 ring-[#b04a68]/25 focus:ring-2 focus:ring-[#b04a68]/60 outline-none p-3 text-[15px] leading-relaxed placeholder:text-[#4a2a34]/35"
        />
        <div className="mt-1 flex justify-between text-[11px] opacity-60">
          <span>{toBook ? 'Tersimpan di perangkat ini, dan dikirim ke petal book.' : 'Hanya tersimpan di perangkat ini.'}</span>
          <span>
            {msg.length}/{MSG_MAX}
          </span>
        </div>
        <label className="mt-4 flex items-start gap-2.5 text-[13px] leading-snug cursor-pointer">
          <input
            type="checkbox"
            checked={toBook}
            onChange={(e) => {
              setToBook(e.target.checked);
              setError('');
            }}
            className="mt-0.5 h-4 w-4 accent-[#b04a68]"
          />
          <span>
            Kirim juga ke <b>petal book</b> untuk Eli.{' '}
            <span className="opacity-70">
              Admin membacanya dulu; yang lolos dijilid jadi buku dan diserahkan lewat jalur resmi. Jangan tulis data pribadi.
            </span>
          </span>
        </label>
        {toBook && (
          <div className="mt-3">
            <label htmlFor="lentera-name" className="block text-[11px] font-semibold opacity-70">
              Nama panggilan di buku (boleh kosong)
            </label>
            <input
              id="lentera-name"
              value={name}
              maxLength={NAME_MAX}
              onChange={(e) => setName(e.target.value)}
              placeholder="Tanpa nama"
              className="mt-1 w-full rounded-lg bg-white/70 ring-1 ring-[#b04a68]/25 focus:ring-2 focus:ring-[#b04a68]/60 outline-none px-3 py-2 text-[14px] placeholder:text-[#4a2a34]/35"
            />
          </div>
        )}
        {error && (
          <p role="alert" className="mt-3 text-[12px] text-[#9a2a3a]">
            {error}
          </p>
        )}
        <div className="mt-5 flex items-center justify-between gap-3">
          <span className="text-[12px] opacity-65">{left > 1 ? `${left} lentera menunggu` : '1 lentera'}</span>
          <div className="flex gap-2">
            <button type="button" onClick={onClose} className="px-4 py-2 rounded-full text-sm hover:bg-black/5">
              Nanti saja
            </button>
            <button
              type="submit"
              disabled={!msg.trim() || sending}
              className="px-5 py-2 rounded-full text-sm font-semibold bg-[#b04a68] text-white disabled:opacity-40 hover:bg-[#9a3d58] transition"
            >
              {sending ? 'Mengirim…' : 'Lepaskan lentera'}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
