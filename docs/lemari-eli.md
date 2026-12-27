# Lemari Eli

Dress-up game at `/mini-games/lemari`. Visitors dress Eli layer by layer, wear a
**Set Panggung** (a full stage look) in one tap, save the look as a 1080×1350
card, or share it as a link (`?o=<item ids>`). Each set carries the story of
where Eli wore it, so the game leads back to real moments.

| Part | File |
|---|---|
| Page | `src/pages/Lemari.jsx` |
| Rules (pure, tested) | `src/lib/lemari.js`, `src/lib/__tests__/lemari.test.js` |
| Wardrobe data | `src/data/lemari.js` |
| Source art | `assets/lemari/*.png`, `*.svg` |
| Built art | `public/minigames/lemari/{full,thumb}/*.webp`, `manifest.json` |
| Build script | `npm run build-lemari` (`scripts/build-lemari-assets.mjs`) |
| Look splitter | `scripts/split-lemari-look.mjs` (one full look → dress + shoes) |
| VRoid renders | `scripts/lemari-vroid/` (Blender fit, compose, colours; see **VRoid renders**) |
| Neck fix | `scripts/lemari-neck.mjs` (see **Leher**) |
| Art check | `npm run check-lemari` (`scripts/check-lemari.mjs`, `scripts/lemari-check/`; see **Pemeriksaan**) |
| Hub card | `LEMARI_IN_HUB` in `src/data/lemari.js`: on since 24 December 2026 (see below) |

**Listed since 24 December 2026**, at the site owner's request: first card on
`/mini-games`, first in the Games menu (`src/config/siteConfig.js`), in
`public/sitemap.xml`, and open to search engines. To hide it again, turn
`LEMARI_IN_HUB` off and undo the other three; a test checks that all four agree.

## Ruang ganti (tata letak)

Halaman ini layar penuh seperti fashion game, bukan halaman web biasa:

- **Header sendiri**: kembali, judul dengan nama set yang sedang dipakai, Acak, Urungkan, Reset, Salin link, Cerita kostum, Jeda animasi, dan Simpan kartu. Di ponsel, Reset dan Salin link pindah ke lembar kartu.
- **Panggung**: lampu sorot dan debu cahaya, dengan tepi digelapkan. Figur Eli setinggi ruang yang tersisa, dengan tepi kanvas memudar.
- **Latar lebar**: latar yang punya versi lebar (`wide: true` di data, sekarang semuanya) digambar tajam memenuhi panggung, setinggi bingkai figur dan di tengah yang sama, jadi lantainya pas di bawah kaki. Sumbernya `assets/lemari/wide/bg_<id>.svg`, dibuat oleh `scripts/lemari-wide/<id>.mjs` dalam satuan kanvas latar aslinya (2480×3507, sumbu figur x 1166, kaki di y 3296), selebar 3,2× tingginya. `scripts/build-lemari-assets.mjs` merendernya ke `public/minigames/lemari/wide/` (tinggi 1400 px) dan mencatatnya di `manifest.wide`. Latar tanpa versi lebar tetap memakai cara lama: kanvas potret dengan tepi memudar dan latar kabur di sekelilingnya. Kartu dan thumbnail tetap memakai versi potret. Cutscene juga memakai versi lebar kalau ada.
- **Tirai depan** di tepi layar (komponen `Drape`) dengan tali emas dan rumbai, di atas latar dan di bawah laci serta header. Tirai tidak digambar di latar lebar, supaya selalu terlihat di layar sempit maupun lebar.
- **Laci** di bawah: empat kelompok (`KELOMPOK` di `src/lib/lemariKelompok.js`: Set, Baju, Aksesori, Cerita; di layar lebar jadi rel di kiri panggung), deretan laci kelompok itu (titik emas = sedang dipakai; kembali ke kelompok membuka laci terakhirnya), baris konteks (warna, tangan, sakelar cutscene), dan barisan item berupa ikon besar dengan nama satu baris. Roda mouse menggulir laci ke samping.
- **Cerita kostum**: kartu di kanan panggung di layar lebar, lembar dari bawah di ponsel.
- **Kartu**: lembar "Simpan kartu" dengan pratinjau, bentuk, ukuran, nama, dan tombol simpan.
- Setiap ganti item memunculkan kilau bintang emas dan figur yang sesaat lebih terang. Keduanya mati saat "Jeda animasi" atau reduced motion aktif.
- Navbar situs disembunyikan selama di Lemari dan kembali seperti semula saat keluar. Footer dan tombol "Jeda animasi" global juga tidak tampil, karena header ruang ganti punya tombol jedanya sendiri.

### Pembukaan yang cepat, gambar yang disimpan, dan keyboard

- **Muat lebih awal**: `scripts/prerender-meta.js` menaruh gambar pembuka dan skrip halaman ini di `<head>`-nya (`src/lib/lemariAwal.js`). Badan Eli selalu; kostum dan latar pembuka hanya untuk pengunjung tanpa `?o=` dan tanpa gaya tersimpan. Skrip kecilnya diizinkan CSP lewat hash di `vercel.json` (`csp.test.js` mencetak hash baru kalau skripnya berubah).
- **Disimpan di perangkat**: `/minigames/lemari/` boleh disimpan browser 7 hari. Alamat gambarnya memakai `?v=` dari `src/data/lemariVersi.js`, yang ditulis di akhir `npm run build-lemari`, jadi gambar yang diganti langsung sampai. Setelah menggabungkan cabang, jalankan `node scripts/lemari-versi.mjs`; tes gagal kalau versinya tidak cocok.
- **Keyboard**: `src/hooks/useKunciFokus.js` menahan Tab di dalam lembar yang terbuka dan mengembalikan fokus ke tombol asalnya.
- **Area sentuh**: tombol ikon di ponsel tetap tampak 36 px, tetapi area sentuhnya 40×44 (pseudo-elemen `before:`).

## Hari Ini, Gayaku, Acak, suasana, reaksi

- **Hari Ini** (`src/data/lemariTantangan.js`): satu ajakan berdandan per hari kalender Jakarta, bergiliran, sama untuk semua orang. Tidak ada nilai atau peringkat; hasilnya kartu dengan judul dan kalimat tantangan. Laci menawarkan ide item: yang disebut di `ide`, lalu yang tag-nya cocok.
- **Gayaku**: rak sampai 12 gaya di browser (`armeniaca_lemari_gaya`, isinya kode yang sama dengan link). Simpan lewat tombol hati atau kartu pertama di laci; hapus bisa dibatalkan.
- **Acak**: tombolnya langsung mengacak lalu membuka laci tema (Bebas, Manis, Panggung, Harian, Gelap) dan kunci "Tetap" (Baju, Sepatu, Aksesori, Latar). `acakGaya` di `src/lib/lemariGaya.js` memilih menurut `tags` dan mencocokkan warna dari `src/data/lemariWarna.json`, yang ditulis `npm run build-lemari`.
- **Suasana** (`components/lemari/Suasana.jsx`): `suasana` pada Set Panggung (berlaku di latar set itu dan di Panggung Teater) atau pada latar: hujan, salju, kelopak, hati, bintang, cahaya, daun, gelembung, kunang, kembangapi (hanya di belakang Eli), serbuk, ombak. Mati saat "Jeda animasi" atau gerak dikurangi.
- **Wajah** (`src/data/lemariWajah.js`, digambar `components/lemari/Wajah.jsx` di atas base_body tanpa mengubah berkasnya): empat puluh tujuh ekspresi (dua puluh dua di antaranya muka idol, 24 Desember 2026) dari potongan mata, alis, mulut, pipi, dan tanda di samping kepala. Bawaannya mengikuti lagu (`EKSPRESI_SET`), bisa dipilih sendiri di tab Wajah, dan ikut tercetak di kartu. Gambar kode ini disetujui pemilik situs pada 23 Desember 2026, sebagai pengecualian dari `prinsip-armeniaca.md` nomor 1.
- **Gerak** (`Figur` di `pages/Lemari.jsx`, `.lm-gerak` di `index.css`): tiap ekspresi punya gerak badan dan kepala. Gambarnya dipotong di garis leher (y 345 dari 1754) dan bagian atasnya hanya `skewX`/`scaleY` dengan poros di garis itu, jadi sambungannya tidak bergeser; jangan pakai `rotate` atau geseran di sana. Mati saat Jeda animasi atau reduced motion.
- **Lagu**: selama cuplikan diputar Eli bergoyang (`goyangLagu`: riang, manis, lembut; mengikuti suasana lagu, bukan ketukannya), lalu membungkuk dan lampu meredup saat cuplikannya usai. Untuk YouTube, statusnya dibaca lewat postMessage `enablejsapi`. Di ponsel lembar cerita mengecil selama lagu diputar.
- **Bingkai kartu**: seluruh badan atau setengah badan (`dekat` di `components/lemari/Kartu.jsx`). **Ukuran**: Post 4:5 (1080×1350) atau Story 9:16 (1080×1920, wajah dan tulisan dijauhkan dari tepi atas dan bawah). Latar kartu memakai versi lebar.
- **Elus kepala**: hanya kepala yang bisa disentuh. Urutannya `ELUSAN` di `lemariWajah.js`; hitungan mulai lagi setelah 2,6 detik.
- **Suara** (`src/lib/lemariSfx.js`): kain, sepatu, kotak musik, hujan, angin, ombak, gelembung, jangkrik, kembang api; semuanya disintesis Web Audio, tanpa berkas dan tanpa suara orang. Memakai tombol suara mini game yang sama, dan suasananya diam saat lagu atau cutscene berjalan.
- **Reaksi**: Eli bernapas, berkedip, dan tersenyum sambil berputar, melompat, bergoyang, atau mengangguk menurut apa yang diganti (`REAKSI` di `Lemari.jsx`).

## Kenangan

Tab **Kenangan** adalah garis waktu semua show di `public/data/eli-show-log.json`. Menggeser penggeser mengganti kostum (`setHari`), panggung, dan suasana ke hari itu tanpa mengubah gaya pemain; `?show=300` membuka satu show. Show yang lagunya belum punya kostum memakai baju latihan, dan show yang lagu unitnya kosong ditulis "belum tercatat", tidak ditebak.

- **Benda kenangan** (`src/data/lemariKenangan.js`, gambar di `components/lemari/BendaKenangan.jsx`): 25 benda, tiga untuk tiap kostum. Kinjirareta Futari baru satu, karena baru satu show yang lagu unitnya tercatat; tambah lagi kalau catatannya sudah ada. Album mengelompokkannya per kostum. Bendanya simbol, faktanya dari catatan show; setiap fakta di ceritanya diuji di `lemariKenangan.test.js`. Menambah benda = menambah tesnya.
- **Kenanganmu**: catatan pemain per show, sampai 100 karakter, hanya di browser (`armeniaca_lemari_kenangan`). Kalau diisi, jadi kalimat di kartu.

## Luaran

Dua belas luaran vektor dari `scripts/lemari-luaran/luaran.mjs` (`node scripts/lemari-luaran/luaran.mjs`, lalu `npm run build-lemari`). Semuanya terbuka di depan. Baju berlengan lebar ditandai `noOuter: true` dan tidak pernah dipakai bersama luaran: yang terakhir dipasang menang, dan `wearOuter` memasang pasangan sederhana (`OUTER_PARTNERS`) sebagai gantinya. `check-lemari` memeriksa setiap pasangan yang boleh (`sleeve:<baju>+<luaran>`).

## Cutscene "Masuk Panggung"

Wearing a Set Panggung (that isn't already worn) plays a short cutscene
(`src/components/lemari/SetCutscene.jsx`, rendered into `<body>` through a
portal): letterbox bars, the red curtain closes with a title card (set name
+ `about`), the new costume loads behind it, then the curtain opens under a
spotlight, about 5 seconds in all. It reuses the stage's own layers (no new art
of Eli). Click, Esc or "Lewati" skips it. It never plays with reduced motion or
the site's "Jeda animasi", and the switch above the sets turns it off
(`armeniaca.lemariCutscene` in localStorage).

Song (at the site owner's request): when the set has an official Apple preview
(`listen.preview`) and the "dengan lagu" switch is on
(`armeniaca.lemariCutsceneSong`, on by default), the preview starts as the
curtain closes and fades out when the cutscene ends or is skipped. Tapping the
set is the tap that loads it: the `Audio` is created inside that click handler
(`startCutsceneSong`) so browsers allow it. The bottom bar credits the song with
a link to Apple Music. Sets whose song only exists as a YouTube fan upload
(Manazashi Sayonara, Usotsuki na Dachou) play their cutscene without a song:
a YouTube player can't be hidden or played as audio only.

## Layers (bottom → top)

1. `bg_*`: background
2. `base_body`: Eli in a black tube top and shorts (shown when a slot is empty).
   All of her hair falls behind the shoulders, so clothes never cover it.
3. `legs_*`: socks and tights (tab "Kaus Kaki"), on the skin under everything
   else; the sheer tights are drawn half transparent, so the legs show through
4. `acc-hand_*`: a bracelet sits on the skin, so sleeves, gloves and the skirts
   drawn in front of the hands cover it. It is drawn on the right wrist as
   seen on screen; `acc-hand_*-kiri` is the same item on the left wrist (see
   **Sisi tangan**)
5. `dress_*`: a dress replaces top and bottom
6. `shoes_*`: over a dress, because the VRoid dresses carry their own tights
   and socks down to the toes, but under trousers, skirts and tops, so
   trousers fall over tall boots (since 8 December 2026; before, shoes were
   drawn over everything). A dress is never worn with a top or bottom, so
   shoes can sit between them. A dress with `shoesUnder: true` has the
   shoes under it, so its skirt falls over tall boots: Kinjirareta and
   Sahabat atau Cinta, long skirts with no tights painted on (`layerOrder`
   in `src/lib/lemari.js`). The yukata is worn only with its geta or
   barefoot (`onlyShoes: ['shoes-geta-pink']`): putting it on takes other
   shoes off and putting other shoes on takes it off; a random look never
   pairs them, and an older share link that does keeps the yukata
7. `bottom_*`: skirt, trousers
8. `top_*`
9. `outer_*`: jacket, cardigan
10. `acc-head_*`, `acc-neck_*`: accessories

Two additions for wide or trailing skirts (`layersFor` in `src/lib/lemari.js`):

- `belakang: true`: part of the item hangs behind Eli. That part is a file of
  its own, `<file>-belakang` (one per colour), drawn before `base_body`, so her
  legs, socks and shoes stand in front of it. The thumbnail shows both parts.
- `tanganDepan: true`: a skirt as wide as her hands. Her forearms and hands
  (`base_body-tangan`, made by `scripts/lemari-neck.mjs`) are drawn once more
  over it, and a hand accessory over them; sleeves still cover both.

## Colours, cards, undo

- **Warna baju polos:** Kaos Polos, Kaus Kaki Pastel, dan Kaus Kaki Gelap
  diwarnai dari gambar aslinya oleh `scripts/lemari-warna.mjs` (satu berkas
  per warna). Jalankan lagi kalau gambar aslinya berubah.
- **Warna:** stage costumes (the dresses of Set Panggung) keep their own colours only, at the
  site owner's request. Other items with `tintable: true` can be recoloured with `TINTS`
  (CSS filters on that layer). The VRoid items come in colours of their own
  instead, recoloured in Blender, each in its own file: `colorways` lists the
  `COLORWAYS` ids an item comes in, its own `file` first and `<file>-<id>`
  for each other colour (`acc-neck_pita-satin-pink.png`). The first is
  usually `asli`, but an item keeps the colour it joined in: the cheongsam
  lolita came in mint, so its red original is `merah`. Both kinds use the same
  picker, and the share link stores the colour as `id~tint`, e.g.
  `dress-ntmu-isshou~burgundy` or `acc-pita-satin~pink`. A colour belongs to
  the item: changing or removing the item drops it. In the wardrobe grid a
  worn colourway shows its colour. Draw tintable items in neutral or
  black-and-white tones so the colours come out clean.
- **Baru:** an item with `added: 'YYYY-MM-DD'` comes first in its tab for
  `NEW_DAYS` (30) days, then takes its place in data order.
  Only the latest delivery (the newest `added` date) carries the "Baru" label.
- **Sisi tangan:** in Aksesori Tangan, "Pakai di tangan: Kiri | Kanan" (as
  seen on screen) moves the accessory to the other wrist, because some
  costumes have their own piece on the right one (Kinjirareta's ruffle). The
  choice belongs to the hand, not the item: it stays when the accessory
  changes or comes off, and when a Set Panggung is put on. Reset goes back
  to the right wrist (the page compares looks with `sameLook`, since the
  link leaves out the side of an empty hand). The share link stores it as
  `id~kiri` (after a colour, if any: `id~tint~kiri`), only while something
  is worn there.
  `SIDE_SLOTS` in the data lists the slots that have sides. The left wrist
  uses `<file>-kiri`: `npm run build-lemari` makes it by mirroring the item
  about the figure's centre line (x 1166 of 2480; base_body's arms are
  mirror images there). An item whose mirror image would read wrong brings
  its own `assets/lemari/<file>-kiri` file, which wins: the watch moves its
  face without mirroring it, so the hands still read 15.06.
- **Bentuk kartu:** Klasik, Polaroid, Tiket Teater (`TEMPLATES` in `components/lemari/Kartu.jsx`),
  with a live preview beside the choice. On phones the card section comes
  after the wardrobe, so the sticky stage never covers it.
- **Urungkan:** button or Ctrl/Cmd+Z, last 30 changes (`pushHistory`).
- **First visit and Reset** show `DEFAULT_SET` (`startingOutfit()`), never the
  bare base. Share links still decode on top of the bare `defaultOutfit()`.
  The next visit reopens the look saved in the browser (`openingOutfit()`),
  except a saved bare base: older versions saved it on every first visit, so
  it counts as nothing chosen.
- **Cerita kostum** sits under the stage: always shown on wide screens, behind
  a "Cerita kostum" button on phones (the stage stays short there, and the
  tabs stick right under it).
- **Cuplikan lagu** (`listen` on a set): a play button for the 30-second
  preview of the song's official JKT48 release, which is Apple's own file
  (iTunes Search API `previewUrl`), loaded only on tap (the play button, or
  tapping the set when the cutscene plays it), with a link to the song
  on Apple Music. Never add song files to this repo: it is public and the
  recordings belong to JKT48 (a test checks no audio file is here). The Ramune
  setlist has no official JKT48 release: at the site owner's request, Usotsuki
  na Dachou and Manazashi Sayonara play a fan upload of the JKT48 version on
  YouTube (`youtube`, youtube-nocookie player on tap; it breaks if the upload
  is removed, and SKE48's originals on Apple Music are the fallback), and Nice
  To Meet You plays SKE48's original.

## Brief for the illustrator

- **One canvas for everything.** Every file has exactly the same size as
  `base_body` (the commissioned set is **2480 × 3507 px**, A4 at 300 dpi),
  transparent background.
- **The repo is public,** so `assets/lemari/` holds web-size copies
  (1240 × 1754), no larger than what the site shows. The illustrator's
  originals stay with the admin. The split script writes at `base_body`'s
  size, and the build halves anything taller than 1800 px.
- **Draw clothes in place.** Each item sits exactly where it falls on the body,
  so the game stacks files at 0,0 with no moving or scaling.
- **The base:** body, face, all of the hair behind the shoulders, and simple
  clothes (black tube top and shorts).
- **One look per file is fine:** the illustrator draws a stage look whole
  (dress, its accessories and shoes); `scripts/split-lemari-look.mjs` cuts it
  into a dress and shoes at the empty band between hem and shoes. Pieces that
  aren't part of a look (a tee, a separate accessory) come one per file.
- **Name files** `<slot>_<id>.png`: `dress_ntmu-isshou.png`,
  `shoes_boots-hitam.png`, `acc-head_pita-merah.png`, `bg_teater.png`.
- Same pose as the base for every item. No logos of official brands.
- **Neck and collars:** draw what is seen from the front, so Eli's neck goes
  into the collar. Never draw the inside of the back of a collar or neckline
  across her neck or chest (a flat panel or band where her skin should show).
  A high collar, a choker or a bow in front of the neck is fine.
- **Cover the base:** a top or dress covers her black tube top, and a bottom
  or dress her black shorts, unless the design means them to show.
- **Shoes and boots** are drawn whole, up to the top of the shaft: the game
  puts trousers, skirts and tops over shoes, and shoes over a dress. Say so
  when a dress's skirt comes down past the knee, and whether tights or socks
  are drawn on it: a long skirt with none gets the shoes under it
  (`shoesUnder`, like Kinjirareta); otherwise it is worn only with some
  shoes or barefoot (`onlyShoes`, like the yukata with its geta).
- **A skirt with a train** (short in front, long behind): send the train as a
  file of its own, `<slot>_<id>-belakang.png`, drawn whole. It goes behind her
  legs; in one piece it would hide them.
- **Clean files:** a transparent background with no leftover haze, no stray
  pixels, no hairline gaps where two parts meet, and every colour of an item
  the very same drawing (same outline).
- **Hand accessories** go on the right wrist as seen on screen (Eli's left
  hand). The game mirrors them onto the other wrist. If a piece has text or a
  dial that would read backwards in a mirror, also send it drawn on the left
  wrist, named `acc-hand_<id>-kiri.png`.
- **Backgrounds** (`bg_<id>.png`, not transparent): keep the middle clear for
  the figure (centred on x 1166, feet at y 3296, floor from y 3170) and put
  detail at the sides, top and floor. No logos or text. The current eight are
  Armeniaca's vector stand-ins: a commissioned one with the same file name
  replaces it (share links keep working), and new places are added as new
  files.
- Tell us the name to credit (e.g. "Ilustrasi: @nama"). It is kept in the data;
  the game prints no credit line for now.

The build script refuses a file whose aspect ratio differs from `base_body`, so
a layer on the wrong canvas can't slip in.

## Adding an item

1. Put the PNG in `assets/lemari/`. Everyday clothes that come on a
   3072 × 4096 canvas are put in place by
   `node scripts/lemari-kiriman/tempatkan.mjs <drawing.png> <slot>_<id>`; then
   cut away the inside of a collar or waistband (**Leher**). A full look is
   split first:
   `node scripts/split-lemari-look.mjs <look.png> dress_<id> shoes_<id>` (it
   refuses a look with no gap, such as a floor-length gown: add that one whole).
   Then run `npm run build-lemari`. Shoes that are pixel-identical to a pair
   already in the wardrobe go in once and are shared by both sets.
2. Add an entry to `LEMARI_ITEMS` in `src/data/lemari.js` (id, slot, name, file,
   credit; `setId` if it belongs to a set). Never rename an existing id: share
   links use it.
3. For a full look, add a `LEMARI_SETS` entry with its `moment`
   (`{ text, to? }`; `to` is e.g. `/profile#timeline`) and, once verified,
   `about`: one line on what the song tells, in our own words (never a lyric
   line), at most `ABOUT_MAX` characters so it fits the card.
4. `npm run test:run`: the data test checks every file exists in the manifest.
5. `npm run check-lemari -- --only <id>,<id>` and its report (see
   **Pemeriksaan**): fix what it finds or record a decision, and commit
   `scripts/lemari-check/accepted.json` with the art. CI fails while a
   finding is undecided.

## Current art

- **Commissioned illustrations** (`credit: 'Ilustrasi: komisi Armeniaca'`, also
  `BASE_CREDIT`; kept in the data, not printed on the card or the page):
  the base, nine stage looks and a black tee. Each look is the costume of a
  unit song Eli performed in theater: Ame no Pianist, Kinjirareta Futari,
  Manatsu no Christmas Rose, Manazashi Sayonara, Nice To Meet You (file
  `ntmy`, first drafted as "NTMU Isshou"; isshou = costume), Renai Kinshi
  Jourei, Sahabat atau Cinta, Usotsuki na Dachou and Wimbledon e Tsureteitte.
  Each look became a dress, a pair of shoes and a Set Panggung, whose
  "Cerita kostum" (`moment`) comes from Eli's show record. Manatsu and RKJ
  share one pair of boots (the files are identical). The originals came as
  `comms @Vinzryyy (armeniaca)`; the SVGs below are drawn in their
  2480 × 3507 units.
- **Second batch of stage looks** (added 24 December 2026, `kostum2` in the
  data; originals 2480 × 3507): Himawari, Junjou Shugi, Blue Rose, Onna no Ko
  no Dairokkan, Kareha no Station and Ai no Iro. Hats and the pearl necklace
  are items of their own; gloves stay on the dress. Himawari and Ai no Iro
  share Flat Putih, Junjou Shugi shares Boots Tali Hitam and Dairokkan shares
  the white ankle boots (same drawings). Blue Rose came as one piece in two
  versions, with and without her thighs drawn: the boots were lifted off the
  coat, the coat's lining and hem continued behind them, and Eli's own legs
  show through, so other shoes go with it. These sets have no `about` yet: what
  the songs tell still needs a good source.
- **Everyday clothes from the same commission** (added 7 December 2026, same
  credit, `daily` in the data): two dresses (brown knit, black pinafore with
  blouse), eight tops (a cream cardigan among them), six bottoms, three pairs of socks,
  sheer black tights, four pairs of shoes and a brown headband. Three were
  touched up for the game (the originals stay as drawn): the sheer white
  blouse and the cream cardigan have the black Kaos Hitam baked in as an
  inner tee, clipped to their outline (so the base's tube top never shows
  through, and the cardigan is a top, not a Luaran layer, so no blouse
  sleeves stick out under it; its id keeps "outer-" for share links), and
  the striped navy sweater's grey fill between the collar points was
  removed so Eli's neck shows. They are
  drawn piece by piece so they mix, and belong to no Set Panggung. The
  illustrator drew them on a **3072 × 4096** canvas around the same base; on
  base_body's canvas a piece is scaled by 1 / 1.283 and placed at
  (−31, 159), found by fitting the tights to the base's legs. The repo keeps
  only the web-size result; the originals stay in the admin's Drive folder.
- **Second batch of everyday clothes** (added 23 December 2026, `komisi` in
  the data): six dresses, two tops, three bottoms, four pairs of socks, five
  pairs of shoes and four head accessories, from the same illustrator on the
  same 3072 × 4096 canvas, so placed the same way. The inside of the cat
  hoodie's hood, of two collars and of the black cargo shorts' waist is cut
  out by `scripts/lemari-neck.mjs`. The hoodie has its hood up (`noHead`): it
  isn't worn with a head accessory. The cloth drawn hanging from its hood
  down to the chest (it hid Eli's long hair) is cut off too, and Eli is drawn
  from `base_body-tudung` under it: the base without the hair outside her
  shoulders.
- **Third batch of everyday clothes** (added 27 December 2026, also `komisi`):
  Atasan Hanbok Merah and Rok Ekor Hitam, on the same 3072 × 4096 canvas. The
  inside of the collar and of the waistband is cut out, and the red outside
  the line at both cuffs (`scripts/lemari-neck.mjs`). The skirt is short in
  front with a long train and came in one piece:
  `scripts/lemari-kiriman/rok-ekor.mjs` follows its hem and splits it into the
  skirt and the train behind Eli (`belakang`). The organza trim under the hem
  was drawn on the black lining; over her legs it is see-through.
- **Simple vector drawings by Armeniaca** in `assets/lemari/*.svg`: thirty-one
  accessories, drawn in the 342 × 730 draft base's units and moved onto the
  illustrated base with one transform (both bases have the same proportions).
  Besides the first four (pita, bando, kalung bunga aprikot, gelang mutiara)
  they follow Eli and her fans: kerang, mutiara and a starfish for "our beloved
  mermaid", a seitansai tiara, a cat clip and cat ears for TanTan, lembayung
  senja colours (her catchphrase), apricot blossoms for Armeniaca and
  #BloomInSpring, a festival wristband, a black stage choker, an oshi-style
  towel, an E for Eli, a school ribbon for Tunas di Balik Seragam (her solo
  Kareha no Station) and a friendship bracelet for Sahabat atau Cinta. Cute
  pieces asked for by the site owner sit with them: a beret, a party hat, a
  padded polka-dot headband, bunny ears, a pink polka-dot bow, twin apricot
  bows, and a watch whose hands show 15.06 (Eli's birthday). Most carry a
  `note`, shown when worn. Then eight backgrounds:
  Studio Krem, Panggung Teater, Teater Sementara, Panggung Konser, Festival
  Prambanan, Seitansai, Meet & Greet and Kamar Live. Each is after a place in
  Eli's archive, and its `note` (shown when picked in Latar) says which. No
  logos or text are drawn in them. Ten more (24 Dec 2026) are imaginary places
  made to suit the clothes, and their `note` says so: Ladang Bunga Matahari,
  Pantai Senja, Stasiun Musim Gugur, Kafe Manis, Festival Kembang Api, Kota
  Bersalju, Negeri Awan, Bawah Laut, Taman Mawar Malam and Kelas Sore. Each
  is one script in `scripts/lemari-wide/` that writes both the portrait and
  the wide SVG from one drawing (`alat/kanvas.mjs`, small props in
  `alat/benda.mjs`). Thirteen more are one place per song, drawn from what the
  song or its title says, and every Set Panggung now names its own place in
  `bg` (Himawari and Kareha no Station use two of the ten). Kenangan still
  shows the real theatre.
- **VRoid Studio preset items** (`credit: 'Model 3D: VRoid Studio (pixiv),
  dipaskan Armeniaca'`): eleven dresses, each with its shoes, and eight neck
  accessories, from VRoid's Whole Sets and Neck Accessories. They were
  recoloured and rendered onto the base in Blender (**VRoid renders** below),
  most in four or more colours. Not costumes Eli wore, so they belong to no
  Set Panggung. pixiv lets them be used in our own work, also commercially,
  but not shared as raw files: only the renders are here, and the `.vrm`,
  `.blend` and texture files stay with the admin.
- The first draft (`public/FashionTime/`: `Base.png`, `NTMU ISSHOU.png`) is
  no longer used by the game.

## VRoid renders

Scripts and how to run them: `scripts/lemari-vroid/` (Blender 5 with the VRM
add-on, `VROID_DIR` pointing at the VRoid files).

1. **Pose.** `fit.py` poses the VRoid rig like the base and renders it
   orthographically from the front onto the base's canvas: the neck on the
   base's neck at 875 px per metre, chest 1.12× as wide, the shoulders
   (clavicles) raised 20°, and the arms at 15.1° from vertical and 1.228× as
   long so the hands still land on hers. Eli's drawn shoulders sit higher and
   squarer than VRoid's; without the raise her skin showed between a dress's
   collar and its sleeves. Some sets add options of their own in
   `dresses.cjs`. The yukata's legs are lengthened so its hem reaches her
   ankles. Its skirt is widened after posing (`--widen`), so it hangs from her
   hips: they are wider than VRoid's and showed at its sides. A set is
   rendered three times: the whole garment,
   the sleeves on their own (faces that follow the arms, cuffs and bracelets
   too) and the shoes, from 30° above with the VRoid body as a holdout so their
   insides stay clear.
2. **Leave out what floats.** Pieces VRoid paints on the skin or ties to its
   own hands don't land on Eli's drawn ones, so they are left out: the candy
   stickers of the cake lolita, the apron dress's wrist cuffs and the gothic
   dress's gloves. Wings and a tail hang behind her: they are rendered on
   their own and kept only outside her outline.
3. **Compose** (`compose.cjs`). Tights, stockings and socks are Eli's own legs
   from the base, recoloured with her shading kept (striped for the apron
   dress, one leg for the gothic dress), with the colour sampled from the
   VRoid legwear, so they always fit her legs. Over them the garment with her
   arms cut out from the armpit down, since her arms hang in front of the
   bodice and the skirt, then the sleeves over her arms. The garment is one
   render, so nothing shows through where a sleeve meets the bodice (two
   separate renders left a hairline there). Above a low neckline her tube top
   is covered with her own skin. Each shoe is scaled onto that foot.
4. **Neck accessories** are rendered at twice the canvas with the VRoid body as
   a holdout pushed 2 mm inside its skin (so the chains and lace VRoid paints
   on the body suit win), then halved. Chains end where they turn in over the
   shoulder.
5. `node scripts/lemari-neck.mjs` (see **Leher**), `npm run build-lemari`,
   then add the items with their `colorways`.

**Atasan buatan Armeniaca** (24 December 2026): Hoodie Es Krim is a vector
drawing (`scripts/lemari-luaran/atasan.mjs`, with the sleeves and shading of
`luaran.mjs`), and Kaos Stroberi, Kaos Garis and Kaos Hati are patterns laid over the
commissioned white Kaos Polos (`scripts/lemari-motif.mjs`), so its lines and
folds stay. The same script draws Atasan Pelaut and Cheongsam Aprikot, whose
collars, bow and buttons are a layer on top of the tee. The pleated skirts (Rok
Kotak, Rok Pelaut, Rok Aprikot) are vectors from `scripts/lemari-luaran/rok.mjs`.

**After free BOOTH items** (24 December 2026). Blus Rimpel is redrawn as a
vector (`atasan.mjs`) after a free blouse by ビンの工房 (booth.pm/ja/items/6855453).
Hoodie Aprikot (`hoodie-aprikot.py`, then `.mjs`) has our outline, ribs and
embroidery over the fabric shading of a free texture by BLUE & GREY
(booth.pm/ja/items/6208458), without its lettering. Both allow changes and
commercial use and need no credit, but forbid sharing the files again: the
downloads and textures stay out of this repo. VRoid's own 3D models are not used.

**Our own drawings of 25 December 2026**, all vectors: Kardigan Rimpel, Bolero
Renda and Jaket Pelaut (`luaran.mjs`), Gaun Maid and Gaun Lolita Kue
(`gaun.mjs`), Pita Satin Besar, Dasi Panjang Bergaris and Choker Renda Mawar
(`leher.mjs`). The last five replace earlier pictures under the same ids, so
old share links still work. The two dresses no longer bring their own socks.

**Korean-style set, 25 December 2026**, vectors too: Jaket Tweed, Jaket Bulu and
Jaket Bomber (`luaran.mjs`), Rok Tweed (`rok.mjs`), Hanbok Aprikot (`gaun.mjs`)
and Leg Warmer (`kaki.mjs`). **Christmas set**, same day (`natal.mjs`): Gaun
Santa, Sweater Natal, Topi Santa, Bando Rusa, Syal Natal, Kaus Kaki Permen, Kostum Sinterklas with
Janggut Sinterklas, Kostum Rusa, Boots Bulu. **European set**, 26 December 2026:
Dirndl, Gaun Paris, Gaun Putri Eropa and Gaun Desa Bunga (`eropa.mjs`), Trench
Coat (`luaran.mjs`). **English nobility** (`inggris.mjs`): Gaun Regency, Gaun
Pesta Dansa, Gaun Victoria, Baju Berkuda, Gaun Teh Sore. **Korean court dress by
era** (`korea.mjs`): Goguryeo, Silla, Goryeo, Dangui Joseon, Wonsam; inspired by
each era, not copies of one museum piece.

**Kardigan Pita** (24 December 2026) is our own drawing, a vector from
`scripts/lemari-luaran/atasan.mjs` like Hoodie Es Krim: cable knit, striped rib,
heart buttons, apricot blossom, over a round-collared blouse with a bow. It
replaced a first version, live for a few hours, that was made from a set.

The first five dresses (Gaun Mawar Mutiara, Yukata Biru Muda, Seragam
Kardigan Peach, Jaket Bertudung Lavender, and the cheongsam lolita in mint)
are VRoid's pastel versions. All eleven are in `dresses.cjs`, so one
`render`, `compose` and `install` remakes every dress.

## Sisi dalam kain

Ilustrator menggambar juga sisi dalam bagian belakang baju, yang lalu tampak di
bawah tepi depannya (rok panjang renda, karet sweater, lubang kaki celana).
`scripts/lemari-neck.mjs` memotongnya dan menggaris sambungannya. Periksa tepi
bawah setiap baju baru dari dekat. Sepatu juga: bagian dalamnya dipotong
hanya di tempat kaki Eli (`kaki`), supaya punggung kaki dan kaus kaki terlihat. Lengan yang menutupi rambut memakai
`tanpaIkal`, supaya ikal ujung rambut tidak tampak seperti coretan lepas.

## Colek dan stiker

- **Colek:** kepala dielus, pipi dan hidung dicolek, tangan diajak tos.
  Urutan wajahnya di `COLEKAN` (`src/data/lemariWajah.js`). Hanya ekspresi dan
  efek, tanpa kalimat yang seolah diucapkan Eli, dan tidak ada bagian badan lain.
- **Stiker kartu:** gambarnya di `src/components/lemari/Stiker.jsx`, aturannya
  di `src/lib/lemariStiker.js` (32 jenis dalam lima kelompok, paling banyak 12 per kartu, letaknya pecahan kartu).
- **Bentuk kartu:** Photobooth (bawaan pemain baru; mukanya dari `wajahBooth`
  di `lemariKartu.js`) dan Imut menyusul Klasik, Polaroid, dan Tiket Teater.
- **Pilihan kartu** (`src/lib/lemariKartu.js`, diingat di perangkat): enam warna,
  Photobooth baju + 3 muka (bawaan), 4, atau 9 muka, dan muka di tiap kotak (`PilihKartu.jsx`). Tombol
  "Muka" di panggung membuka laci Wajah.
- **Menyimpan kartu:** `src/lib/lemariGambar.js` menggambar fotonya langsung ke
  kanvas. Jangan kembali ke `toBlob` html-to-image untuk seluruh kartu: di Safari
  dan iPhone fotonya bisa kosong. Uji juga di mesin Safari, bukan hanya Chrome.
- **Berbagi:** "Salin caption" menyalin teks dan link gaya; pratinjau link-nya
  `public/og/lemari.jpg`.

## Selalu berpakaian

Tanpa gaun, atasan dan bawahan yang kosong diisi yang sederhana
(`lengkapi` di `src/lib/lemari.js`, isinya `OUTER_PARTNERS`), jadi Eli tidak
pernah tinggal memakai kemben atau celana hitam gambar dasarnya. Halaman
memakainya di setiap perubahan, link bagikan, dan gaya yang tersimpan.

## Leher

A garment drawn or rendered without a body shows the inside of its own back
through the neckline: a flat panel or collar band across Eli's neck, as if
the clothes didn't go round it. `node scripts/lemari-neck.mjs` cuts that
part out of the layer along the collar's own front edges (traced in
base_body's pixels), so her neck and chest show and the neck goes into the
collar. Since 8 December 2026 it covers the pinafore's blouse, the cream rib
top, the yukata, the peach cardigan uniform, the lavender hooded jacket, the
apron dress and the cheongsam lolita (every colour of each), and the cream
cardigan, whose opening now shows the Kaos Hitam's crew neck (`fill`). It
edits `assets/lemari/*.png` in place and skips a file already done. Run it
again after re-rendering a VRoid set or replacing one of those drawings,
then `npm run build-lemari`, and check the neck at 1:1. A new garment with
the same fault gets its own cut in the script.

## Pemeriksaan

`npm run check-lemari` checks every item's built layer against Eli's base and
against every item it can be worn with, and writes a report with pictures to
`.lemari-check/index.html` (not committed; add `--open` to open it). Magenta
marks what was found. CI runs it with `--ci` and fails on any finding nobody
has decided on. It reads the built files, so run `npm run build-lemari`
first. The checks are in `scripts/lemari-check/core.mjs` (tested in
`src/lib/__tests__/lemariCheck.test.js`), tuned on the wardrobe of
8 December 2026; the command and report in `scripts/check-lemari.mjs`.

| Key | What it finds |
|---|---|
| `neck` | A dress, top or cardigan over Eli's neck and upper chest. A script can't tell the front of a collar (fine: a high collar, a choker, a bow) from the inside of its back drawn across her neck (wrong, see **Leher**), so a person looks at the neck, drawn and enlarged, every time. |
| `tube`, `shorts` | Her black tube top or shorts showing under a top, bottom or dress, or through it. |
| `skirt` | Shoes drawn over a dress's skirt (shoes sit over dresses). The yukata had this with tall boots, and Kinjirareta and Sahabat atau Cinta until they got `shoesUnder`. |
| `peek` | A boot shaft wider than the trousers over it, showing beside them. A foot under the hem is fine. |
| `hidden` | Shoes under a dress (`shoesUnder`) hidden below its hem, by tights or socks painted on the dress. Its skirt may cover the tops of boots. |
| `over` | Only if `LAYER_ORDER` changes: shoes drawn over trousers. |
| `foot` | A shoe off Eli's foot, ending above her sole (her toes show) or far below it. |
| `socks` | Socks off her legs. |
| `colour` | A colour of an item whose outline differs from its first colour. |
| `specks`, `haze`, `cracks` | Stray pixels; a leftover background or soft brush; a hairline gap inside a garment. The part behind Eli is checked too (`<id>-belakang`). |
| `centre` | A garment off Eli's centre line (an asymmetric design is fine: record it). |

Pairs follow the game's own rules (`wearItem`) and layer order: items that
can't be worn together, like the yukata and shoes, aren't checked together,
and a new rule or order is checked as it is.

**Deciding.** A finding stays open until the drawing is fixed or it is
recorded in `scripts/lemari-check/accepted.json` with a reason:

- `npm run check-lemari -- --ok <key> "<why>"`: a person looked; right as drawn.
- `npm run check-lemari -- --todo <key> "<why>"`: a known problem, to fix
  later. It is listed on every run and doesn't fail CI.

A `neck` record keeps a fingerprint of the pixels looked at: when the drawing
changes there, the neck is looked at again. A key ending in `+*` covers every
pair of that item (`skirt:dress-kinjirareta+*`). Records that no longer match
a finding are listed, to be removed. `--json` prints the findings for tools,
and `--dir <folder>` checks layers built elsewhere.

**New items.** After `npm run build-lemari`, run
`npm run check-lemari -- --only <id>,<id>`: it checks those items against
everything, pairs included, and adds a preview of each (alone, with a few
partners, and the neck enlarged). Look at it at full size before deciding.

**If the base changes,** the check stops: it finds Eli's tube top, shorts,
neck and feet in base_body's own pixels and compares their sizes with the
current base's, so retune `baseRegions` in `core.mjs`.

**Baseline, 8 December 2026.** 30 findings were looked at and recorded as
ok:
- 25 necks;
- the gaps between straps on the lavender jacket, the chiffon blouse and the
  heeled sandals;
- the ruched socks, which are wider than the leg;
- the tube top in Manazashi Sayonara's neckline, which reads as a dark inner
  top.

It found tall boots drawn over the skirts of Kinjirareta and Sahabat atau
Cinta: those two dresses now have the shoes under them (`shoesUnder`), so
the skirt falls over the boots. Stray pixels in the cream cardigan, the
flared jeans and the joggers were removed. The yukata can be worn with its
geta (`onlyShoes`): the geta stays clear of its hem.

## Phase 2 hooks (not used yet)

`tags` on items (for *Tema Hari Ini*: a daily theme scored by matching tags)
and `unlock` (for *Koleksi*: items opened by playing) are already in the data,
so phase 2 doesn't change the format.

Tombol **Lagu** di panggung memutar cuplikan kostum yang dipakai (`TombolLagu` di `src/pages/Lemari.jsx`); lagu yang hanya ada di YouTube membuka cerita kostum. Bot yang lebih lebar dari kaki celana memakai `diDalam` dan berkas `<file>-bawah`.

## Laci Dress dan Kostum; topi pet (26 Des 2026)

Slot `dress` tampil sebagai dua laci (`laciDari` di `src/lib/lemariKelompok.js`): **Kostum** berisi baju
panggung (`setId`) dan baju bertema (`kostum: true`), **Dress** berisi sisanya. Slot dan link bagikan tidak
berubah. Topi Pet Suede, Kotak, dan Perca digambar `scripts/lemari-luaran/topi.mjs`.

## Dua belas barang bertema (26 Des 2026)

`scripts/lemari-luaran/cerita.mjs`: Gaun Putri Duyung, Kebaya Modern, Piyama
Beruang, Gaun Majalah Putri, Boots Motor, Kaos Loreng, Rok Panjang Tebal, Celana
Basket, Kupluk, Gelang Tumpuk, Layangan. Jaket Kulit ada di `luaran.mjs`. Warna
baru: `turquoise`.

## Baju tradisional Indonesia (26 Des 2026)

`scripts/lemari-luaran/nusantara.mjs`: tujuh baju daerah (laci Kostum) dan tiga
hiasan kepala pasangannya. Terinspirasi busana daerahnya; digambar tanpa foto
rujukan, jadi koreksi dari orang daerahnya didahulukan.

## Baju kasual (26 Des 2026)

`scripts/lemari-luaran/kasual.mjs`: Overall Denim, Kemeja Kotak, Tank Top Lucu
(gambar beda tiap warna), Jins Longgar, Jersey Basket.

## Laci Setelan (26 Des 2026)

`src/data/lemariSetelan.js`: padanan lengkap siap pakai dalam bentuk link berbagi.
Disusun Armeniaca; jangan ditulis sebagai pilihan Eli.

## Gaya 2026 (26 Des 2026)

`scripts/lemari-luaran/tren.mjs`: delapan baju kasual mengikuti tren 2026.
Di berkas yang sama ada kilas tren 2020–2025, dua barang per tahun. Catur, rok
denim panjang, sweater di bahu, jaket barn, dan boots koboi dipilih dari
pengetahuan umum, bukan dari sumber yang tercatat.

## Baju kantoran (26 Des 2026)

`scripts/lemari-luaran/kantoran.mjs`: delapan barang. Bunga di Batik Jumat karangan
sendiri, bukan motif daerah tertentu.

## Seragam zoo keeper (26 Des 2026)

`scripts/lemari-luaran/zookeeper.mjs`: empat barang, versi umum. Tanpa nama atau
logo kebun binatang, dan bukan tiruan baju yang pernah dipakai Eli.
