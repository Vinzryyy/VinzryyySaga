/**
 * /admin/lentera — antrean harapan Lentera Harapan (#WhenThePetalsFall)
 * untuk petal book Eli, dan isi buku yang sudah disetujui.
 *
 * Password harian sama dengan /admin/jadwal (diperiksa /api/lentera-harapan).
 * Password hanya di memori halaman ini (state React), tidak disimpan.
 * Harapan tidak diubah di sini: setujui apa adanya atau tolak.
 */
import React, { useState } from 'react';
import { postLenteraApi } from '../lib/lenteraBook';

const HARI_WIB = new Intl.DateTimeFormat('id-ID', { weekday: 'long', timeZone: 'Asia/Jakarta' });
const TGL = new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Jakarta' });

const inputCls =
  'w-full px-3 py-2 rounded-lg bg-white border border-[color:var(--retro-brown-dark)]/15 focus:border-[color:var(--retro-burgundy)]/50 focus:ring-2 focus:ring-[color:var(--retro-burgundy)]/15 focus:outline-none text-sm text-[color:var(--retro-text-primary)]';
const labelCls = 'block text-[10px] font-black uppercase tracking-[0.2em] text-[color:var(--retro-text-muted)] mb-1.5';
const btnPrimary =
  'inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full bg-[color:var(--retro-burgundy)] text-[color:var(--retro-cream)] text-xs font-black uppercase tracking-[0.15em] hover:opacity-90 disabled:opacity-40 transition-opacity';
const btnGhost =
  'inline-flex items-center justify-center gap-2 px-4 py-2 rounded-full border border-[color:var(--retro-brown-dark)]/15 text-xs font-bold text-[color:var(--retro-text-secondary)] hover:border-[color:var(--retro-burgundy)]/40 hover:text-[color:var(--retro-burgundy)] disabled:opacity-40 transition-colors';
const h2Cls = 'text-[10px] font-black uppercase tracking-[0.3em] text-[color:var(--retro-text-muted)] mb-3';

const Shell = ({ children }) => (
  <main className="relative bg-[color:var(--retro-bg-primary)] min-h-screen pt-28 md:pt-32 pb-20 px-4 sm:px-6 md:px-12">
    <title>Admin Lentera Harapan · Armeniaca</title>
    <meta name="robots" content="noindex, nofollow" />
    <div className="max-w-3xl mx-auto">
      <p className="text-[10px] font-black uppercase tracking-[0.4em] text-[color:var(--retro-burgundy)] mb-2 inline-flex items-center gap-2">
        <i className="ri-lock-line" /> Admin · #WhenThePetalsFall
      </p>
      <h1 className="font-header text-4xl md:text-5xl font-black tracking-tighter text-[color:var(--retro-text-primary)] mb-8">
        Lentera Harapan
      </h1>
      {children}
    </div>
  </main>
);

const Wish = ({ w, children }) => (
  <li className="rounded-2xl border border-[color:var(--retro-brown-dark)]/10 bg-white p-5">
    <p className="text-[15px] leading-relaxed text-[color:var(--retro-text-primary)]">“{w.msg}”</p>
    <p className="mt-2 text-xs text-[color:var(--retro-text-muted)]">
      {w.name || 'Tanpa nama'} · {TGL.format(new Date(w.createdAt))}
    </p>
    {children}
  </li>
);

/** Teks polos untuk tata letak buku: satu harapan per paragraf. */
export const bookText = (wishes) => wishes.map((w) => `“${w.msg}”\n— ${w.name || 'Tanpa nama'}`).join('\n\n');

export default function AdminLenteraPage() {
  const [password, setPassword] = useState(null);
  const [pwInput, setPwInput] = useState('');
  const [unlocking, setUnlocking] = useState(false);
  const [pending, setPending] = useState([]);
  const [book, setBook] = useState([]);
  const [busyId, setBusyId] = useState(null);
  const [confirmId, setConfirmId] = useState(null);
  const [status, setStatus] = useState(null);

  const load = async (pw) => {
    const [p, b] = await Promise.all([
      postLenteraApi({ action: 'list_pending', password: pw }),
      postLenteraApi({ action: 'list_book', password: pw }),
    ]);
    setPending(p.wishes || []);
    setBook(b.wishes || []);
  };
  const lock = () => {
    setPassword(null);
    setPending([]);
    setBook([]);
  };
  const onError = (err, prefix) => {
    if (err.status === 401) {
      lock();
      setStatus({ tone: 'error', text: 'Hari sudah berganti — masukkan password hari ini.' });
    } else setStatus({ tone: 'error', text: `${prefix}: ${err.message}` });
  };

  const unlock = async (e) => {
    e.preventDefault();
    setUnlocking(true);
    setStatus(null);
    try {
      await load(pwInput);
      setPassword(pwInput);
      setPwInput('');
    } catch (err) {
      setStatus({ tone: 'error', text: err.message });
    } finally {
      setUnlocking(false);
    }
  };
  const refresh = async () => {
    try {
      await load(password);
      setStatus(null);
    } catch (err) {
      onError(err, 'Gagal memuat');
    }
  };
  const act = async (w, action) => {
    setBusyId(w.id);
    try {
      await postLenteraApi({ action, password, id: w.id });
      setPending((l) => l.filter((x) => x.id !== w.id));
      if (action === 'approve') setBook((l) => [...l, w]);
      setStatus({ tone: 'ok', text: action === 'approve' ? 'Masuk petal book.' : 'Ditolak dan dihapus dari antrean.' });
    } catch (err) {
      onError(err, action === 'approve' ? 'Gagal menyetujui' : 'Gagal menolak');
    } finally {
      setBusyId(null);
      setConfirmId(null);
    }
  };
  const copyBook = async () => {
    try {
      await navigator.clipboard.writeText(bookText(book));
      setStatus({ tone: 'ok', text: `${book.length} harapan disalin.` });
    } catch {
      setStatus({ tone: 'error', text: 'Peramban menolak menyalin.' });
    }
  };

  if (!password) {
    return (
      <Shell>
        <div className="rounded-2xl border border-[color:var(--retro-brown-dark)]/10 bg-white p-6 md:p-8">
          <form onSubmit={unlock} className="space-y-3 max-w-sm">
            <label className="block">
              <span className={labelCls}>Password hari {HARI_WIB.format(new Date())}</span>
              <input type="password" autoComplete="current-password" required value={pwInput} onChange={(e) => setPwInput(e.target.value)} className={inputCls} />
            </label>
            <button type="submit" disabled={unlocking || !pwInput} className={btnPrimary}>
              <i className="ri-lock-unlock-line" /> {unlocking ? 'Memeriksa…' : 'Buka'}
            </button>
            {status && <p className="text-red-700 text-sm">{status.text}</p>}
          </form>
        </div>
      </Shell>
    );
  }

  return (
    <Shell>
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6 text-xs text-[color:var(--retro-text-muted)]">
        <span>Password hari {HARI_WIB.format(new Date())} · terbuka</span>
        <span className="inline-flex gap-2">
          <button type="button" className={btnGhost} onClick={refresh}><i className="ri-refresh-line" /> Muat ulang</button>
          <button type="button" className={btnGhost} onClick={() => { lock(); setStatus(null); }}>Kunci</button>
        </span>
      </div>
      {status && (
        <div role="status" className={`mb-6 rounded-lg px-4 py-3 text-sm ${status.tone === 'error' ? 'bg-red-50 text-red-700 border border-red-200' : 'bg-emerald-50 text-emerald-800 border border-emerald-200'}`}>
          {status.text}
        </div>
      )}

      <h2 className={h2Cls}>Menunggu dibaca · {pending.length}</h2>
      {pending.length === 0 ? (
        <p className="mb-10 rounded-2xl border border-dashed border-[color:var(--retro-brown-dark)]/20 p-6 text-sm text-[color:var(--retro-text-secondary)]">Antrean kosong.</p>
      ) : (
        <ul className="mb-10 space-y-3">
          {pending.map((w) => (
            <Wish key={w.id} w={w}>
              <div className="mt-4 flex flex-wrap gap-2">
                <button type="button" disabled={busyId === w.id} className={btnPrimary} onClick={() => act(w, 'approve')}>
                  <i className="ri-check-line" /> Masuk buku
                </button>
                {confirmId === w.id ? (
                  <button type="button" disabled={busyId === w.id} className={`${btnGhost} !text-red-700`} onClick={() => act(w, 'reject')}>
                    Yakin hapus?
                  </button>
                ) : (
                  <button type="button" className={btnGhost} onClick={() => setConfirmId(w.id)}>Tolak</button>
                )}
              </div>
            </Wish>
          ))}
        </ul>
      )}

      <div className="flex items-center justify-between mb-3">
        <h2 className={`${h2Cls} !mb-0`}>Petal book · {book.length} harapan</h2>
        <button type="button" disabled={!book.length} className={btnGhost} onClick={copyBook}><i className="ri-file-copy-line" /> Salin teks buku</button>
      </div>
      <ul className="space-y-3">
        {book.map((w) => <Wish key={w.id} w={w} />)}
      </ul>
    </Shell>
  );
}
