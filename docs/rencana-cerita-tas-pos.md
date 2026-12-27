# Rencana cerita kota: «Tas Pos yang Ketinggalan»

Status: garis besar disetujui pemilik 23 Des 2026; naskah lengkap di naskah-tas-pos.md, menunggu OK. Belum ada kode.

## Inti

Pemain baru turun dari kereta. Petugas stasiun menitipkan tas pos tua yang tertinggal di kereta pertama.
Isinya tujuh surat. Alamatnya luntur, yang terbaca cuma satu petunjuk tentang penerimanya.
Mengantar surat = mengenal warga, masuk ke rumah mereka, dan membantu satu hal kecil.
Surat ketujuh kosong: pemain sendiri yang mengisinya. Tamatnya makan malam bersama di halaman kampung.

Tema: orang yang baru datang pelan-pelan punya tempat. Lama main kira-kira 20-30 menit.

## Aturan yang dijaga

- Tanpa pertarungan, poin, level, batas waktu, peta mini, atau panah. Angin (G) tetap jadi penunjuk jalan.
- Warga dan surat tidak bercerita tentang Eli; semua tokoh fiktif.
- Pusat kota tidak ditambah benda. Isi baru ada di dalam rumah.
- Cerita bisa tamat kapan saja dimainkan, siang atau larut malam. Kalau penerima surat sedang pulang, pintunya bisa diketuk.
- Teks dulu. Suara hanya direkam sesudah jumlah karakter dilaporkan dan disetujui.
- Warna terang dan bersih, tidak kusam.

## Tujuh surat

| # | Petunjuk di amplop | Penerima | Bantuan kecil | Tempat baru |
|---|---|---|---|---|
| 1 | "Untuk yang setiap pagi merapikan daun" | Penyapu halaman | Tidak ada; ia mengajari cara membaca petunjuk | - |
| 2 | "Untuk yang bangkunya menghadap Gerbang" | Nenek di bangku | Mengambilkan kacamata dari rumahnya, lalu membacakan suratnya | Rumah Nenek |
| 3 | "Untuk dua orang yang selalu duduk bersebelahan" | Dua tetangga kampung | Suratnya sobek dua; tiap orang menyimpan ingatan yang berbeda, pemain memilih urutan ceritanya | Rumah Dua Tetangga |
| 4 | "Untuk tangan yang baunya aprikot" | Penjual selai | Memetik tiga aprikot di taman timur, lalu mengaduk selai | Dapur Selai |
| 5 | "Untuk yang tahu dalamnya sumur" | Penimba sumur | Mencari dari mana denting di pantai, lalu bercerita kepadanya | - |
| 6 | "Untuk yang membuat malam tidak gelap" | Pembuat lentera (warga baru) | Memilih kertas dan memasang satu lentera di depan rumah yang gelap | Bengkel Lentera |
| 7 | Amplop kosong | Pemain | Menulis satu kalimat untuk orang berikutnya yang turun dari kereta | - |

Surat 2-6 boleh diantar dengan urutan bebas. Surat 7 terbuka sesudah keenamnya sampai.

**Penutup.** Halaman kampung diberi meja panjang; semua penerima datang membawa sesuatu dari suratnya masing-masing
(selai, lentera, cerita). Satu kursi kosong untuk pemain. Tas pos digantung di stasiun, dan meja itu
tetap ada setiap kali pemain kembali.

## Warga: jadwal dan misi

Jadwal harian sudah ada untuk warga kota. Yang ditambah:
- penerima surat punya rumah yang benar-benar bisa didatangi menurut jam;
- sesudah suratnya sampai, kebiasaannya berubah sedikit (nenek pindah duduk ke dekat tetangga, sumur punya lonceng kecil);
- empat titipan baru di luar cerita, memakai sistem titipan yang sudah ada.

## Rumah dan toko

Empat ruangan: Rumah Nenek, Rumah Dua Tetangga, Dapur Selai, Bengkel Lentera.
Memakai rumah yang sudah berdiri (kampung timur laut dan dua rumah di jalan barat), jadi bagian luar tidak berubah.
Keluar dari ruangan kembali ke depan pintunya.

## Simpan progres dan HP

- Progres tersimpan otomatis di perangkat; ada "Lanjutkan" dan "Ulang dari awal" (dengan konfirmasi).
- Isi tas (B) memperlihatkan surat, petunjuknya, dan yang sudah sampai.
- Ukuran tombol, teks, dan balon dialog diperiksa di layar HP rebah dan tablet.
- Tiap ruangan diuji lajunya di mode jalan kaki.
- Kalimat surat ketujuh hanya disimpan di perangkat. Kalau nanti mau dibaca pengunjung lain, perlu moderasi dulu.

## Urutan kerja

1. Naskah lengkap semua surat dan dialog. **Pemilik membaca dan memberi OK.**
2. Mesin cerita dan simpan progres, dengan tes (modul baru, terpisah dari berkas lama).
3. Satu ruangan sampai jadi: Rumah Nenek. **Pemilik menilai gayanya.**
4. Tiga ruangan lain, warga pembuat lentera, empat titipan baru.
5. Surat ketujuh dan makan malam bersama.
6. Uji main dari awal sampai tamat pada pagi, sore, dan larut malam; ukuran laptop, HP, tablet; perbaiki yang rusak.

Berhenti sebelum commit atau push; menunggu kata "push" dari pemilik.

## Status 23 Des 2026: surat 4 selesai dibangun
Dapur Selai (`/armeniacaTown/dapur-selai`), memetik tiga aprikot di pohon berbuah taman timur, mengaduk selai, dan label cuaca pilihan pemain (`getTas().label`, 0–2) yang tampil di meja dapur dan lapak selai. Label ini dipakai lagi di penutup. Berikutnya: surat 5 (sumur dan lonceng pantai).

## Status 23 Des 2026: surat 5 selesai dibangun
Penimba sumur (H5 saat malam) → lonceng angin pantai timur laut (`DengarLonceng.jsx`: lima lonceng, kabut terangkat, kota kelihatan) → bercerita dengan tiga pilihan. Yang sudah menemukan loncengnya langsung bercerita (`sumurSudah`). Sesudahnya `LoncengSumur.jsx` berdenting di sumur. Kalimat tambahan di luar naskah: `DENTING` dan `sumurLagi`. Berikutnya: surat 6 (Bengkel Lentera).

## Status 23 Des 2026: surat 6 selesai dibangun
Ketuk rumah H5 (gelap sampai suratnya sampai) → Bengkel Lentera (`/armeniacaTown/bengkel-lentera`) → surat satu kampung → pilih kertas (`RangkaiLentera.jsx`, `getTas().warna` 0–3) → lampion bengkel menyala satu per satu dan `LenteraDepan.jsx` terpasang di depan rumahnya. Petunjuk warga (`PETUNJUK`) muncul sesudah tiga surat. Pindah rumah: penimba sumur ke H4; anak penghitung kelopak dan tukang roti ke H0. Kalimat di luar naskah: "Sekarang rumahnya kelihatan dari jalan.", "Kertas yang mana?", dan kata kerangka sesudah tamat. Berikutnya: surat 7 (amplop kosong), empat titipan, makan malam penutup.

## Status 23 Des 2026: surat 7 selesai dibangun
Terbuka sesudah enam surat sampai: pembuat lentera di bengkel → `TulisSurat.jsx` (satu kalimat, paling banyak 110 huruf, `getTas().tulisan`, hanya di perangkat; "Nanti dulu" dan Esc menyimpan tulisan setengah jadi). Boleh dikirim kosong. Isinya terlihat di tas dan dipakai lagi di penutup. Kalimat di luar naskah: "Masih ada satu amplop di tas", "Tanyakan amplop yang tidak ada tulisannya.", "Tanyakan ke pembuat lentera", "Sudah disegel…". Berikutnya: makan malam penutup, lalu empat titipan.

## Status penutup (23 Desember 2026)

Makan bersama dan keadaan sesudah tamat sudah dibangun. Meja muncul setelah tujuh surat sampai; adegannya meminjam jam (sore sampai malam) dan mengembalikannya. Esc membatalkan dan boleh diulang. Pembuat lentera yang berkeliling malam hanya digambar di laptop; di HP pembuatnya tetap di bengkel. Sisa: empat titipan warga, lalu main dari awal sampai tamat.

## Status empat titipan (23 Desember 2026)

Apel, kipas, teh, dan jalan semut sudah dibangun. Tujuan angin mengikuti letak penerimanya, atau tempatnya menurut jam (`pada`). Di HP warga yang terlibat titipan ikut digambar saat pemain di dekatnya, paling banyak empat (`tambahanHp` di TownVillagers.jsx). Skrip main penuh: simpanan kosong sampai tamat.
