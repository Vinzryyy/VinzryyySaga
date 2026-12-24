/* Menyimpan gambar story-nya. Di komputer dan Android gambarnya diunduh atau dibagikan seperti biasa. Halaman web di
   iPhone tidak bisa menaruh gambar langsung di Foto: jalannya lewat menu Bagikan, atau gambarnya ditekan lama. */

const NAMA = 'eli-wrapped-2026.jpg';
export const ALAMAT = 'https://www.armeniaca.online/wrapped-2026';

/** iPhone dan iPad. iPad mengaku Mac, jadi layar sentuhnya ikut ditanya. */
export const perangkatApel = ({ userAgent = '', platform = '', maxTouchPoints = 0 } = navigator) =>
  /iP(hone|ad|od)/.test(userAgent) || (/Mac/.test(platform) && maxTouchPoints > 1);

/** Browser di dalam aplikasi, seperti X atau Instagram. Di iPhone, yang begini tidak menyebut Safari. */
const diDalamAplikasi = () => perangkatApel() && !/Safari\//.test(navigator.userAgent);

/**
 * Tautan halamannya: lewat menu Bagikan di HP, disalin di komputer. Menjanjikan
 * kabar untuk ditulis di tombolnya, atau kosong kalau menunya sudah bicara sendiri.
 */
export async function bagikanTautan(title, text) {
  if (navigator.share && window.matchMedia('(pointer: coarse)').matches) {
    try {
      await navigator.share({ title, text, url: ALAMAT });
      return '';
    } catch (e) {
      if (e.name === 'AbortError') return '';
    }
  }
  try {
    await navigator.clipboard.writeText(ALAMAT);
    return 'Tautan disalin';
  } catch {
    return ALAMAT.replace('https://www.', ''); // tidak boleh menyalin: alamatnya diperlihatkan
  }
}

const alamatIsi = (berkas) =>
  new Promise((beres, gagal) => {
    const r = new FileReader();
    r.onload = () => beres(r.result);
    r.onerror = () => gagal(r.error);
    r.readAsDataURL(berkas);
  });

/**
 * kotak: dialog yang memperlihatkan gambarnya. gambar(): menggambar story-nya, menjanjikan kanvasnya.
 */
export function buatSimpan({ kotak, gambar }) {
  const img = kotak.querySelector('img');
  const bagi = kotak.querySelector('.bagi');
  let berkas = null; // gambar yang sudah jadi
  let ke = 0;

  /** Kanvasnya dijadikan berkas sebelum tombolnya ditekan: Safari hanya mau membuka menu Bagikan kalau tidak disuruh menunggu. */
  async function siapkan(kanvas) {
    const n = ++ke;
    berkas = null;
    const isi = await new Promise((beres) => kanvas.toBlob(beres, 'image/jpeg', 0.93));
    if (!isi) throw new Error('gambarnya gagal dibuat');
    const b = new File([isi], NAMA, { type: isi.type });
    if (n === ke) berkas = b;
    return b;
  }

  function unduh(b) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(b);
    a.download = NAMA;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }

  function buka(judul, kalimat) {
    kotak.querySelector('h3').textContent = judul;
    kotak.querySelector('p').textContent = kalimat;
    kotak.querySelector('.selesai').onclick = () => kotak.close();
    kotak.onclose = () => img.removeAttribute('src');
    if (!kotak.open) kotak.showModal();
  }

  /** Gambarnya diperlihatkan, supaya bisa ditekan lama. bisa: menu Bagikan ada di browser ini. */
  async function perlihatkan(b, bisa) {
    // bukan alamat blob: menu tekan lama di browser dalam aplikasi tidak selalu bisa menyimpannya
    img.src = await alamatIsi(b);
    img.hidden = false;
    bagi.hidden = !bisa;
    bagi.onclick = () => navigator.share({ files: [b] }).catch(() => {});
    buka(
      'Gambarnya sudah jadi',
      perangkatApel()
        ? 'Tekan lama gambarnya, lalu pilih Simpan ke Foto (Save to Photos).'
        : 'Kalau belum tersimpan, tekan lama gambarnya atau ambil tangkapan layar.',
    );
  }

  function gagal() {
    img.hidden = true;
    bagi.hidden = true;
    buka('Gambarnya gagal dibuat', 'Muat ulang halaman ini, lalu coba sekali lagi.');
  }

  async function bagikan(b) {
    const jari = window.matchMedia('(pointer: coarse)').matches;
    const bisa = jari && !!navigator.canShare?.({ files: [b] });
    const apel = perangkatApel();
    if (bisa && !diDalamAplikasi()) {
      try {
        await navigator.share({ files: [b] });
        return;
      } catch (e) {
        // Di Android menunya ditutup berarti tidak jadi. Di iPhone bisa juga pilihan simpannya tidak ketemu.
        if (e.name === 'AbortError' && !apel) return;
      }
    }
    if (!apel) unduh(b);
    if (jari) await perlihatkan(b, bisa);
  }

  return {
    siapkan,
    /** Dipanggil dari tombolnya. Gambar yang sudah siap langsung dibagikan, tanpa menunggu apa pun. */
    simpan(tombol) {
      if (berkas) return bagikan(berkas);
      tombol.disabled = true;
      return Promise.resolve(gambar())
        .then(siapkan)
        .finally(() => { tombol.disabled = false; })
        .then(bagikan, gagal);
    },
    /** Isinya berubah: gambar yang lama jangan dipakai. */
    lupakan() {
      ke++;
      berkas = null;
    },
  };
}
