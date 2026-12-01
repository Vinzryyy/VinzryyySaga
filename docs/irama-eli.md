# Irama Eli

Rhythm game at `/mini-games/irama`. Apricot blossoms fall in four lanes and
are tapped on the beat (keys **D F J K**, or tap the lane; a ribbon is held
to its end). It uses the unit songs Eli performed in theater, and Eli stands
on stage in that song's costume. After each round comes the song's story,
with a link that opens the costume in Lemari Eli. The game is a way back to
the moment (docs/prinsip-armeniaca.md). A round always plays to the end:
there is no losing.

| Part | File |
|---|---|
| Page (song list, result, story) | `src/pages/Irama.jsx` |
| Play screen (canvas, clock, input) | `src/components/minigames/irama/IramaPlay.jsx` |
| Audio (fetch, decode, cache) | `src/components/minigames/irama/audio.js` |
| Costume figure, Lemari link | `src/components/minigames/irama/CostumeFigure.jsx` |
| Rules (pure, tested) | `src/lib/irama.js`, `src/lib/__tests__/irama.test.js` |
| Songs | `src/data/irama.js` (from `LEMARI_SETS`) |
| Hub card | `IRAMA_IN_HUB` in `src/data/irama.js`: off, link-only for now |

**Link-only for now**, like Lemari Eli: no card on `/mini-games`, `noindex`
(`PAGES.irama`) and not in `public/sitemap.xml`. To list it, turn
`IRAMA_IN_HUB` on (the hub card is already written), drop `noindex` and add
the URL to the sitemap. A test checks that the three agree.

## Songs

Every Set Panggung in `LEMARI_SETS` whose `listen` has an Apple `preview` is
a song, so adding a costume with a preview adds a song, and removing a
preview removes it. The two Ramune songs that only have a fan upload on
YouTube can't be played: the game needs the audio itself.

The song is Apple's own 30-second preview of the official release, fetched
when a round starts. **Never put song files in this repo**: it is public and
the recordings belong to JKT48 (a Lemari test checks that no audio file is
here). Apple serves the previews with CORS, and `vercel.json`'s CSP lets the
page fetch them (`connect-src` includes `https://audio-ssl.itunes.apple.com`;
a test checks this, since without it the live site can't load a song while
the dev server can). Every screen names the recording, the play screen
included: beside the lanes, or at the top on smaller screens (with no link,
so a tap can't leave the round). The song list, the pause menu and the
result also link to it on Apple Music.

## How the notes are made

Charts are never stored. `lib/irama.js` makes them from the decoded preview
each time it loads, in three steps. The notes follow what a listener hums
back: the singing first, the band where no one sings.

1. **`analyse`**, every 10 ms:
   - **Onsets:** spectral flux over 40 log-spaced bands (about a quarter
     octave each, so a kick counts as much as a cymbal). That gives an onset
     curve, a kick-and-bass curve, and each frame's brightness and loudness.
   - **Melody:** the sung line, or the leading instrument where no one
     sings. Each frame's spectral peaks (up to 5 kHz) add to every pitch
     they could be a harmonic of, from C3 to C6 (pitch salience). A Viterbi
     path through those pitches makes jumps cost more the bigger they are,
     so it stays on one voice instead of hopping between the notes of a
     chord. A frame has a `pitch` only where the sound at that pitch is
     clearly harmonic (its harmonics stand above the gaps between them).
   - **Where melody notes start** (`melody`): the harmonics, measured at the
     line's own pitch, rise after a dip. That's a new syllable. A slide into
     a note moves the harmonics without lifting them. A drum hit lifts the
     gaps as much as the harmonics. Neither counts.
2. **`findBeat`**: the tempo comes from the onset curve's autocorrelation,
   folded into 90–180 BPM. The period and phase are then fitted finely over
   the whole clip. The beat goes where kick and bass land, not on off-beat
   hi-hats.
3. **`makeChart`**: grid points (beats, eighths, sixteenths, depending on
   the difficulty) where a melody note starts, or the band hits clearly,
   are the candidates.
   - **Long notes:** `sustainedNotes` finds where the melody settles on a
     pitch and keeps it (until the pitch moves, the sound stops, or a new
     syllable starts). Each long note takes its grid point first and
     becomes a hold that ends where the singing lets go. On Mudah and
     Normal nothing else is played while it lasts.
   - **Picking:** bar by bar, strongest first, up to the difficulty's notes
     per second, spaced apart. A band hit counts 0.6 of its strength, and
     one close to a clear syllable waits until the syllables are placed:
     where someone sings, the band only fills the gaps. What quiet bars
     leave unused goes to the strongest notes still out, up to half again a
     bar's share.
   - **Chords:** on Sulit, the strongest lone beats get a second note.
   - **Lanes follow the melody:** a note higher than the sung notes around
     it leans right, and a step up or down moves the next lane the same
     way. A note with no pitch (a drum) leans by brightness instead. A lane
     used less than its share is nudged forward, so every finger gets
     notes. A seeded random only breaks ties.
   - A lane isn't reused when the next note comes quickly, nor three notes
     in a row. After a chord, both of its lanes count.

The same audio gives the same chart. A browser decodes the same file at a
hair's different gain from one visit to the next (about 0.05%). So the clip
is scaled to a fixed loudness first, ranked values and the pitch path's
scores are rounded, and exact ties on the grid always fall the same way
(`TIE_MS`). Without these steps, a borderline hold, chord or lane changed
between visits. Another browser's decoder may still differ slightly, so
scores stay in the browser (`irama.best`, no leaderboard; see **Cheats**).

Measured on the seven current previews:
- The tempo found is the best fit of every BPM from 90 to 180, and a whole
  number for each studio recording.
- The pitch path was checked against spectrograms: it sits on the voice's
  fundamental (its harmonics line up with the visible ones), through
  vibrato and slides.
- Against the old charts (onsets by strength, lanes by brightness, a hold
  after any long gap), with the same number of notes, on average:

  | | Notes on a sung syllable | Holds on a long sung note | Lane moves with the pitch |
  |---|---|---|---|
  | Mudah | 40% → 73% | 0 of 5 → 6 of 6 | 36% → 86% |
  | Normal | 43% → 65% | 0.3 of 4 → 9 of 9 | 37% → 74% |
  | Sulit | 40% → 48% | 0 → 5 of 5 | 40% → 62% |

  The syllables and long notes in this table come from the same melody
  analysis, so it shows the charts follow it; the spectrograms are what
  show the analysis follows the singing.
- Every chart came out identical across three separate browser sessions
  (one of them an emulated Pixel 7 with a 4× slower CPU): the time, lane
  and length of every note, at every difficulty.
- `analyse` takes about 130 ms on a laptop and 400 ms on that slowed phone
  (180 ms before the melody), once per song per visit.

| Tingkat | Notes | Spacing | Holds |
|---|---|---|---|
| Mudah | beats; sung notes also on eighths; ~1.3/s | ≥ 400 ms | a note sung 1 beat or longer |
| Normal | + eighths; sung notes also on sixteenths; ~2.4/s | ≥ 200 ms | sung ¾ beat or longer |
| Sulit | + sixteenths, ~4/s | ≥ 120 ms | sung ¾ beat or longer; chords on 10% of notes |

## Timing and scoring

- **Clock:** the play screen times everything by the audio clock.
  `getOutputTimestamp()` gives the moment being heard. A press is timed by
  its event's `timeStamp`, not by the frame that handles it.
- **Pause:** pausing stops the song, and resuming restarts it at the same
  moment after a 3-2-1. The AudioContext keeps running, so iPhone needs no
  new tap. The game also pauses itself when:
  - the tab is hidden or the window loses focus;
  - the sound stops moving for 1.2 s, or the AudioContext leaves `running`
    (a call, earphones dropping out, Safari's `interrupted`);
  - the tab was already hidden when the round would start (left while the
    song loaded) or when the 3-2-1 ends: no `visibilitychange` comes for a
    tab that is already hidden, and a round played there unseen would be
    scored.

  "Lanjut" is a tap, so the sound may start again. Any pause during the
  3-2-1 (Esc, Jeda, leaving the tab) stops it and shows the menu again. A
  held Esc pauses once: its repeats don't count.
- **Keyboard:** on a Mac, Chrome and Safari send no keyup for a key let go
  while Cmd is down. The lane lets go when that key comes down again or Cmd
  comes up, so it never sticks.
- **Judgements** (± ms): Sempurna 45, Bagus 90, Lumayan 135. A press within
  180 ms but later than Lumayan uses the note up as Meleset, and an earlier
  press is ignored. A hold counts twice: when pressed, and when held to its
  end (letting go within 120 ms of the end counts).
- **Score:** 1,000,000 × the weighted share (1, 0.7, 0.4, 0).
- **Grades:** S ≥ 95%, A ≥ 90%, B ≥ 80%, C ≥ 70%, otherwise D. Badges for a
  full combo and for all Sempurna.
- **Geser waktu** (−250 to +250 ms) shifts the clock for late audio, such as
  Bluetooth earphones. After a round with 12 or more hits that are off by
  20 ms or more on average, the result suggests the shift and applies it in
  one tap.
- **Kecepatan bunga** 1–10 sets how long a blossom falls (2.3 s to 0.77 s).

## Cheats

A fan rhythm game's leaderboard filled up with cheats passed round as
snippets to paste in the console: one sets the points in localStorage, one
plays every note perfectly, one unlocks every card. Here:
- **Taps made by a script do nothing.** Keys and pointer events a script
  dispatches are untrusted (`isTrusted` false), and the play screen ignores
  them, so a snippet that fires them on time can't play a round.
- **The bests are sealed** (`sealBest`/`openBest`): a value typed into
  `irama.best` by hand is dropped, and only entries a run can make are kept
  (score = 1,000,000 × accuracy, the grade of that accuracy, all Sempurna
  only at full score).
- **Nothing to unlock** yet.

None of this stops someone who reads the code, and it doesn't need to: the
bests never leave the browser, so a cheat only fools its maker. A
leaderboard would need the server to judge the round itself, from the
song's chart and the press log, and to look at how the presses spread
around each note: people scatter by 10 ms or more, a script doesn't.

## On phones

- **Touch:** tap a lane anywhere along it; several fingers work at once
  (pointer events, one per finger). The stage takes no zoom or scroll
  gestures (`touch-action: none`), so quick double taps don't zoom on
  iPhone. Key letters are only drawn with a keyboard (`pointer: fine`).
- **Sound:**
  - It starts from the "Main" tap, which also plays a silent blip to wake
    the audio on iPhone.
  - `navigator.audioSession.type = 'playback'` lets it play with the silent
    switch on (iOS 16.4 and later). The setting holds for the whole window,
    so between rounds (the result, the song list, leaving the page)
    `releaseAudio()` sets it back to `auto`: the site's other sounds follow
    the silent switch again and don't stop the music of other apps. The
    AudioContext is suspended then too, so it stops working in the
    background.
  - If the browser still holds the sound when the round opens (a call,
    Siri), the screen asks for one more tap, says so if the sound stays
    held, and "Pilih lagu lain" goes back.
- **Loading:** a preview that hasn't arrived after 20 s (weak signal, a
  captive portal) counts as a connection error, and "Batal" on the loading
  screen goes back to the songs at any time.
- **Safari:** it has no `getOutputTimestamp` or `outputLatency`, so the
  clock carries `currentTime` on smoothly between its steps. The hold
  ribbons draw their own rounded rectangle, since `roundRect` is missing
  before iOS 16.
- **Memory:** only the two most recent decoded songs are kept (about 11 MB
  each).
- **Tested:** in headless Brave (Chromium with AAC), emulating a Pixel 7 and
  an iPhone 14 with Safari's missing APIs removed, the CPU slowed 4×, and
  real touch events sent over the DevTools protocol.
  - A planned round (taps on time, late, early, skipped, a hold let go
    early) scored exactly as planned on both.
  - Frames held 60 fps.
  - Loading took 1.5–3 s.
  - Pause, resume and landscape all worked.

  Not yet tried on a real iPhone or Android phone.

