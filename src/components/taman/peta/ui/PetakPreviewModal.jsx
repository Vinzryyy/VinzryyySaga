/**
 * Peta — Kartu pratinjau petak.
 * (Dipecah dari pages/TamanPeta.jsx.)
 */

// PetakPreviewModal — info panel yg muncul saat user click petak.
// Show name + description + CTA "Lanjut" yang trigger navigate. Modal
// dismiss via tap luar, button Batal, atau Escape. Kalau petak.statusOnly
// true, CTA disembunyiin (status info aja, no nav — buat air mancur).
export const PetakPreviewModal = ({ petak, onClose, onConfirm }) => {
  if (!petak) return null;
  const statusOnly = Boolean(petak.statusOnly);
  return (
    <div
      // z-index extreme: drei <Html> labels + Arme cinematic container
      // (z-[2147483637]) di atas modal kalau pake z-40. Bump ke max-int
      // range supaya tombol Batal/Masuki bisa di-click.
      className="absolute inset-0 z-[2147483639] flex items-center justify-center px-4 pb-4"
      style={{ paddingTop: '6rem' }}
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="petak-preview-title"
    >
      <div className="absolute inset-0 bg-black/65 backdrop-blur-md" />
      <div
        className="relative w-full max-w-md max-h-full overflow-y-auto rounded-2xl border border-white/15 bg-[#1c1614]/92 px-5 py-6 sm:px-7 sm:py-8 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="text-[10px] uppercase tracking-[0.3em] mb-2"
          style={{ color: petak.accent + 'cc' }}
        >
          {petak.eyebrow}
        </div>
        <h3
          id="petak-preview-title"
          className="text-white text-2xl sm:text-3xl mb-4 leading-tight"
          style={{
            fontFamily: '"Fraunces Variable", serif',
            fontStyle: 'italic',
          }}
        >
          {petak.name}
        </h3>
        <p
          className="text-white/75 text-[12px] sm:text-sm leading-relaxed mb-6 whitespace-pre-line"
          style={{ fontFamily: '"Fraunces Variable", serif' }}
        >
          {petak.longDesc}
        </p>
        {petak.koleksi && <p className="-mt-2 mb-6 text-[12px] sm:text-sm text-[#ffc2d0]">{petak.koleksi}</p>}
        {petak.alasan && (
          <p
            className="-mt-2 mb-6 border-t border-white/15 pt-4 text-[12px] sm:text-sm leading-relaxed"
            style={{ fontFamily: '"Fraunces Variable", serif', color: petak.accent }}
          >
            {petak.alasan}
          </p>
        )}
        <div className="flex flex-row gap-2 sm:gap-3 justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 sm:px-5 py-2 sm:py-2.5 rounded-full border border-white/20 text-white/70 text-xs sm:text-sm hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40 focus-visible:ring-offset-2 focus-visible:ring-offset-[#1c1614] transition"
          >
            {statusOnly ? 'Tutup' : 'Batal'}
          </button>
          {!statusOnly && (
            <button
              type="button"
              onClick={onConfirm}
              className="px-4 sm:px-5 py-2 sm:py-2.5 rounded-full bg-white text-black text-xs sm:text-sm font-medium hover:bg-white/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60 focus-visible:ring-offset-2 focus-visible:ring-offset-[#1c1614] transition"
            >
              {petak.cta} →
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
