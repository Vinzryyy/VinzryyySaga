/**
 * Photostrip — web photobox experience.
 *
 * Features:
 *  - Frame picker: the frames, their windows and photo counts live in
 *    src/data/photostripFrames.js (e.g. 3 or 6 photos in a two-strip frame)
 *  - Gallery upload mode: pick photos from device (twibon-style)
 *  - Camera mode: 3-2-1 GSAP-animated countdown, shutter sound, auto-capture
 *  - Live thumbnail strip below camera (fills as shots are taken)
 *  - Low-light hint while the camera picture is too dark (lib/photostripLight)
 *  - Review phase: per-slot re-take / re-upload + filter selector before compositing
 *  - Front / back camera toggle
 *  - Filters: Normal · Grayscale · Warm · Vintage (CSS on previews, the same
 *    steps on the strip's pixels: see lib/photostripFilters)
 *  - Result: change the filter, or the frame among those taking as many photos;
 *    save the strip or any single photo
 *  - Petal burst animation on result reveal
 *  - Web Share API (native share sheet on mobile)
 *  - iOS download: share sheet ("Simpan Gambar"), else a normal download
 *  - A way to Foto Bareng (/photostrip/bareng), the same strip with friends
 *    on their own phones
 *
 * Drawing is in lib/photostripCompose (shared with Foto Bareng).
 */

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Helmet } from 'react-helmet-async';
import { Link } from 'react-router-dom';
import gsap from 'gsap';
import FramePicker, { FrameCredit } from '../components/photostrip/FramePicker';
import { DEFAULT_FRAME_ID, FRAMES, frameById } from '../data/photostripFrames';
import { pageUrl } from '../lib/pageMeta';
import { cameraErrorMessage, isIosDevice, openCamera, playShutter, useLowLightHint } from '../lib/photostripCamera';
import { canvasToBlob, captureVideoFrame, drawStrip, loadFrameAssets, renderShotBlob } from '../lib/photostripCompose';
import { FILTERS } from '../lib/photostripFilters';
import { framesFor, slotMapFor, windowAspect } from '../lib/photostripLayout';
import { saveImage, shareImage } from '../lib/photostripShare';
import { countPlay } from '../lib/playCounter';

const COUNTDOWN_START  = 3;
const BETWEEN_SHOTS_MS = 900;
const SHARE_TITLE      = 'HarmoniKebaikan × Armeniaca';

// ─── Petal burst at an element center ───────────────────────────────────────
function triggerPetalBurst(el) {
  if (!el || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const rect = el.getBoundingClientRect();
  const cx = rect.left + rect.width / 2;
  const cy = rect.top  + rect.height / 3;
  const FILLS = [
    'var(--retro-burgundy-light)', 'var(--retro-burgundy)',
    'var(--retro-sepia)', 'var(--retro-gold-light)',
  ];
  for (let i = 0; i < 14; i++) {
    const size = 8 + (i % 3) * 5;
    const fill = FILLS[i % FILLS.length];
    const node = document.createElement('div');
    node.style.cssText = 'position:fixed;top:0;left:0;pointer-events:none;z-index:9998;';
    node.innerHTML = `<svg width="${size}" height="${Math.round(size * 1.3)}" viewBox="0 0 24 32" aria-hidden="true">
      <path d="M12 2 C18 6,21 14,19 22 C17 28,13 30,12 30 C11 30,7 28,5 22 C3 14,6 6,12 2 Z" fill="${fill}"/>
    </svg>`;
    document.body.appendChild(node);
    const jit  = Date.now() % 1000;
    const ang  = (i / 14) * 360 + ((jit + i * 17) % 40) - 20;
    const rad  = (ang * Math.PI) / 180;
    const dist = 60 + ((jit + i * 31) % 70);
    gsap.fromTo(node,
      { x: cx - size / 2, y: cy - size / 2, scale: 0.2, opacity: 0.9, rotation: (jit + i * 53) % 360 },
      {
        x: cx - size / 2 + Math.cos(rad) * dist,
        y: cy - size / 2 + Math.sin(rad) * dist,
        scale: 1.2, opacity: 0,
        rotation: `+=${120 + (i % 3) * 80}`,
        duration: 0.65 + (i % 3) * 0.1,
        ease: 'power2.out',
        onComplete: () => node.remove(),
      }
    );
  }
}

// A pill-shaped choice (photo count, mode, filter, frame), 44 px tall to tap.
function Chip({ selected, onClick, disabled, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-pressed={selected}
      className="min-h-11 px-4 rounded-full text-xs font-medium border-2 transition disabled:opacity-40"
      style={{
        borderColor: selected ? 'var(--retro-burgundy)' : 'var(--retro-border)',
        backgroundColor: selected ? 'var(--retro-burgundy)' : 'transparent',
        color: selected ? 'var(--retro-cream)' : 'var(--retro-text-secondary)',
      }}
    >
      {children}
    </button>
  );
}

// An underlined text button with a 44 px tall tap area.
function TextButton({ onClick, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="min-h-11 px-4 text-xs underline"
      style={{ color: 'var(--retro-text-muted)' }}
    >
      {children}
    </button>
  );
}

const DownloadIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M12 3v12"/><path d="M7 10l5 5 5-5"/><path d="M5 21h14"/>
  </svg>
);

// ────────────────────────────────────────────────────────────────────────────
export default function PhotostripPage() {
  // phase: 'idle' | 'camera' | 'gallery' | 'combo' | 'review' | 'result'
  const [phase, setPhase]               = useState('idle');
  const [frameId, setFrameId]           = useState(DEFAULT_FRAME_ID);
  const [shotCount, setShotCount]       = useState(() => frameById(DEFAULT_FRAME_ID).shots[0]);
  const [inputMode, setInputMode]       = useState('camera'); // 'camera' | 'gallery' | 'combo'
  const [shotsTaken, setShotsTaken]     = useState(0);
  const [shotPreviews, setShotPreviews] = useState([]);
  const [countdown, setCountdown]       = useState(null);
  const [flash, setFlash]               = useState(false);
  const [resultUrl, setResultUrl]       = useState(null);   // object URL of the strip
  const [notice, setNotice]             = useState(null);   // camera, photo or strip problem to show
  const [liveStream, setLiveStream]     = useState(null);   // { stream, token } for the camera phase to play
  const [facingMode, setFacingMode]     = useState('user');
  const [selectedFilter, setSelectedFilter] = useState('none');
  const [canShare, setCanShare]         = useState(false);
  const [swapIndex, setSwapIndex]       = useState(null); // index of slot selected for swap in review
  const [isCompositing, setIsCompositing] = useState(false);
  const [singles, setSingles]           = useState([]);   // a JPEG Blob per photo, for saving one at a time

  const frame  = frameById(frameId);
  const aspect = windowAspect(frame);
  // Review, gallery and combo grids: 3 across for 3 or 6 photos, else 2.
  const cols   = shotCount % 3 === 0 ? 3 : 2;

  const videoRef             = useRef(null);
  const streamRef            = useRef(null);
  const canvasRef            = useRef(null);
  const shotBufferRef        = useRef([]); // HTMLCanvasElement (camera) or HTMLImageElement (gallery)
  const timerRef             = useRef(null);
  const retakeSlotRef        = useRef(null);
  const facingModeRef        = useRef('user');
  const shotCountRef         = useRef(shotCount);
  const countdownElRef       = useRef(null);
  const resultImgRef         = useRef(null);
  const galleryInputRef       = useRef(null);
  const pendingGallerySlotRef = useRef(null);
  const returnPhaseRef        = useRef('review'); // where retake-mode camera returns to
  const resultBlobRef         = useRef(null);     // the strip as a JPEG Blob, for download and share
  const resultUrlRef          = useRef(null);     // its object URL, revoked when replaced
  const streamTokenRef        = useRef(0);        // bumped per camera start; older starts give up
  const singlesTokenRef       = useRef(0);        // bumped per batch of single photos; older batches stop

  const lowLight = useLowLightHint(videoRef, phase === 'camera');
  const isIos = isIosDevice();

  // Keep refs in sync with state
  useEffect(() => { shotCountRef.current = shotCount; }, [shotCount]);

  // Check Web Share API support
  useEffect(() => {
    setCanShare(typeof navigator.share === 'function');
  }, []);

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(t => t.stop());
      streamRef.current = null;
    }
  }, []);

  useEffect(() => () => {
    stopCamera();
    clearTimeout(timerRef.current);
    singlesTokenRef.current++;
    if (resultUrlRef.current) URL.revokeObjectURL(resultUrlRef.current);
  }, [stopCamera]);

  // Reset swap selection whenever review phase is exited
  useEffect(() => {
    if (phase !== 'review') setSwapIndex(null);
  }, [phase]);

  // ── GSAP animate countdown on each tick ──────────────────────────────────
  useEffect(() => {
    if (countdown !== null && countdownElRef.current) {
      gsap.fromTo(
        countdownElRef.current,
        { scale: 1.7, opacity: 1 },
        { scale: 1, opacity: 1, duration: 0.85, ease: 'power3.out' },
      );
    }
  }, [countdown]);

  // ── Single photos, made ahead so a tap can save one at once ──────────────
  // (an await inside a tap handler loses the gesture the share sheet needs).
  const prepareSingles = useCallback(async (shots, filter, shape) => {
    const token = ++singlesTokenRef.current;
    setSingles([]);
    const made = [];
    for (let i = 0; i < shots.length; i++) {
      // One photo at a time, letting the page answer taps in between.
      await new Promise(res => setTimeout(res, 0));
      if (token !== singlesTokenRef.current) return;
      try {
        made[i] = await renderShotBlob(shots[i], shape, FILTERS[filter].steps);
      } catch {
        made[i] = null;
      }
      if (token !== singlesTokenRef.current) return;
      setSingles([...made]);
    }
  }, []);

  // ── Composite shots + frame onto hidden canvas ────────────────────────────
  const composeStrip = useCallback(async (shots, filter, stripFrame, count, { celebrate = false } = {}) => {
    setIsCompositing(true);
    setNotice(null);

    try {
      const assets = await loadFrameAssets(stripFrame);
      // Let the spinner paint before the pixel work below holds the page.
      await new Promise(res => requestAnimationFrame(() => setTimeout(res, 0)));

      const canvas = canvasRef.current;
      drawStrip(canvas, stripFrame, assets, shots, FILTERS[filter].steps, slotMapFor(stripFrame, count));

      // Made before any tap, so download and share can run straight from it
      // (an await inside a tap handler loses the gesture on mobile).
      const blob = await canvasToBlob(canvas, 'image/jpeg', 0.95);
      const url = URL.createObjectURL(blob);
      if (resultUrlRef.current) URL.revokeObjectURL(resultUrlRef.current);
      resultBlobRef.current = blob;
      resultUrlRef.current = url;
      setResultUrl(url);
      setPhase('result');
    } catch {
      setNotice('Strip gagal dibuat. Periksa koneksi internetmu, lalu coba lagi.');
      return;
    } finally {
      setIsCompositing(false);
    }

    prepareSingles(shots.slice(0, count), filter, windowAspect(stripFrame));

    // Petal burst after the image renders (first build only, not filter changes)
    if (celebrate) {
      requestAnimationFrame(() => {
        requestAnimationFrame(() => triggerPetalBurst(resultImgRef.current));
      });
    }
  }, [prepareSingles]);

  // ── Capture one frame from the live video ────────────────────────────────
  const captureFrame = useCallback(() => {
    const video = videoRef.current;
    if (!video || video.readyState < 2) return;

    // Mirror only for front camera (matches mirrored preview)
    const tmp = captureVideoFrame(video, facingModeRef.current === 'user');

    playShutter();
    setFlash(true);
    setTimeout(() => setFlash(false), 170);

    const previewUrl = tmp.toDataURL('image/jpeg', 0.6);

    if (retakeSlotRef.current !== null) {
      // Retake mode: replace single slot
      const slot = retakeSlotRef.current;
      shotBufferRef.current[slot] = tmp;
      setShotPreviews(prev => {
        const next = [...prev];
        next[slot] = previewUrl;
        return next;
      });
      retakeSlotRef.current = null;
      stopCamera();
      setCountdown(null);
      setPhase(returnPhaseRef.current);
    } else {
      // Normal mode: accumulate shots
      shotBufferRef.current.push(tmp);
      setShotPreviews(prev => [...prev, previewUrl]);
      const newCount = shotBufferRef.current.length;
      setShotsTaken(newCount);

      if (newCount >= shotCountRef.current) {
        stopCamera();
        setCountdown(null);
        setPhase('review');
      } else {
        timerRef.current = setTimeout(() => startCountdown(), BETWEEN_SHOTS_MS);
      }
    }
  }, [stopCamera]); // eslint-disable-line react-hooks/exhaustive-deps

  // ── 3-2-1 countdown then capture ─────────────────────────────────────────
  const startCountdown = useCallback(() => {
    let t = COUNTDOWN_START;
    setCountdown(t);
    const tick = () => {
      t--;
      if (t <= 0) {
        setCountdown(null);
        captureFrame();
      } else {
        setCountdown(t);
        timerRef.current = setTimeout(tick, 1000);
      }
    };
    timerRef.current = setTimeout(tick, 1000);
  }, [captureFrame]);

  // ── Start (or restart) camera stream ─────────────────────────────────────
  const startStream = useCallback(async (facing) => {
    setNotice(null);
    stopCamera();
    clearTimeout(timerRef.current);
    // A quick camera flip starts a second stream before the first is playing;
    // only the newest one may start a countdown, or two would run at once.
    const token = ++streamTokenRef.current;
    const isCurrent = () => token === streamTokenRef.current;
    try {
      const stream = await openCamera(facing);
      if (!isCurrent()) {
        stream.getTracks().forEach(t => t.stop());
        return;
      }
      streamRef.current = stream;
      setLiveStream({ stream, token });
      setPhase('camera');
    } catch (err) {
      if (isCurrent()) setNotice(cameraErrorMessage(err));
    }
  }, [stopCamera]);

  // ── Play the camera once its <video> is on the page ──────────────────────
  // Done here, after React has rendered the camera phase, not in a
  // requestAnimationFrame after setPhase: on a busy phone that frame can come
  // first, find no <video>, and leave the camera black with no countdown.
  useEffect(() => {
    const video = videoRef.current;
    if (phase !== 'camera' || !video || !liveStream) return;
    const { stream, token } = liveStream;
    if (video.srcObject === stream || token !== streamTokenRef.current) return;
    video.srcObject = stream;
    video.play().then(() => {
      if (token !== streamTokenRef.current) return;
      clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => startCountdown(), 700);
    }).catch(() => {
      if (token === streamTokenRef.current) {
        setNotice('Kamera tidak mau menyala. Tutup aplikasi lain yang memakai kamera, lalu coba lagi.');
      }
    });
  }, [phase, liveStream, startCountdown]);

  // ── Gallery: open file picker for a specific slot ─────────────────────────
  const openGalleryPicker = useCallback((slotIndex) => {
    pendingGallerySlotRef.current = slotIndex;
    galleryInputRef.current?.click();
  }, []);

  // ── Gallery: handle file selected ─────────────────────────────────────────
  const handleGalleryFile = useCallback(async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = ''; // reset so same file can be picked again

    const reader = new FileReader();
    const dataUrl = await new Promise(resolve => {
      reader.onload = ev => resolve(ev.target.result);
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(file);
    });

    // A photo this browser can't decode (e.g. HEIC outside Safari) would
    // otherwise leave the slot empty without a word.
    const img = new Image();
    const decoded = dataUrl !== null && await new Promise(resolve => {
      img.onload = () => resolve(true);
      img.onerror = () => resolve(false);
      img.src = dataUrl;
    });
    if (!decoded) {
      setNotice('Foto itu tidak bisa dibuka di browser ini (mungkin formatnya HEIC). Pilih foto lain, atau screenshot fotonya dulu.');
      return;
    }
    setNotice(null);

    const slotIndex = pendingGallerySlotRef.current;
    if (slotIndex === null) return;

    shotBufferRef.current[slotIndex] = img;
    setShotPreviews(prev => {
      const next = [...prev];
      next[slotIndex] = dataUrl;
      return next;
    });
  }, []);

  // ── Combo: open camera for a single slot, return to combo after ──────────
  const handleComboCamera = useCallback((slotIndex) => {
    retakeSlotRef.current  = slotIndex;
    returnPhaseRef.current = 'combo';
    startStream(facingMode);
  }, [facingMode, startStream]);

  // A frame offers its own photo counts; keep the count when it has it.
  const handleSelectFrame = useCallback((id) => {
    const next = frameById(id);
    setFrameId(next.id);
    if (!next.shots.includes(shotCountRef.current)) setShotCount(next.shots[0]);
  }, []);

  const handleStart = useCallback(() => {
    const n = shotCountRef.current;
    setNotice(null); // e.g. a camera error from before switching to Dari Galeri
    setShotsTaken(0);
    retakeSlotRef.current = null;
    // The full frame image is only needed for the strip; fetch it while the photos are taken.
    loadFrameAssets(frame).catch(() => {}); // composeStrip asks again and reports a failure

    if (inputMode === 'gallery' || inputMode === 'combo') {
      shotBufferRef.current = new Array(n).fill(null); // index-based assignment
      setShotPreviews(new Array(n).fill(null));
      setPhase(inputMode === 'combo' ? 'combo' : 'gallery');
    } else {
      returnPhaseRef.current = 'review';
      shotBufferRef.current  = []; // push-based, must start empty
      setShotPreviews([]);
      startStream(facingMode);
    }
  }, [facingMode, frame, inputMode, startStream]);

  const handleFlip = useCallback(async () => {
    const next = facingMode === 'user' ? 'environment' : 'user';
    facingModeRef.current = next;
    setFacingMode(next);
    setCountdown(null);
    await startStream(next);
  }, [facingMode, startStream]);

  const handleRetakeSlot = useCallback((slotIndex) => {
    if (inputMode === 'gallery') {
      openGalleryPicker(slotIndex);
    } else if (inputMode === 'combo') {
      // Return to combo phase so user can pick camera or gallery for that slot
      setPhase('combo');
    } else {
      returnPhaseRef.current = 'review';
      retakeSlotRef.current  = slotIndex;
      startStream(facingMode);
    }
  }, [facingMode, inputMode, openGalleryPicker, startStream]);

  // ── Manual shutter: cancel countdown and capture immediately ─────────────
  const handleManualShutter = useCallback(() => {
    clearTimeout(timerRef.current);
    setCountdown(null);
    captureFrame();
  }, [captureFrame]);

  // ── Swap two slots in review phase ────────────────────────────────────────
  const handleSwapSlot = useCallback((i) => {
    setSwapIndex(prev => {
      if (prev === null) return i;           // select first slot
      if (prev === i)   return null;         // deselect same slot
      // swap buffers and previews
      const buf = [...shotBufferRef.current];
      [buf[prev], buf[i]] = [buf[i], buf[prev]];
      shotBufferRef.current = buf;
      setShotPreviews(ps => {
        const next = [...ps];
        [next[prev], next[i]] = [next[i], next[prev]];
        return next;
      });
      return null; // clear selection after swap
    });
  }, []);

  const handleBuildStrip = useCallback(() => {
    countPlay('photostrip'); // once per visitor per WIB day (lib/playCounter.js)
    composeStrip(shotBufferRef.current, selectedFilter, frame, shotCountRef.current, { celebrate: true });
  }, [composeStrip, frame, selectedFilter]);

  const handleResultFilterChange = useCallback((filter) => {
    setSelectedFilter(filter);
    composeStrip(shotBufferRef.current, filter, frame, shotCountRef.current);
  }, [composeStrip, frame]);

  const handleResultFrameChange = useCallback((id) => {
    const next = frameById(id);
    setFrameId(next.id);
    composeStrip(shotBufferRef.current, selectedFilter, next, shotCountRef.current);
  }, [composeStrip, selectedFilter]);

  // ── Download / Share ──────────────────────────────────────────────────────
  // Both reach navigator.share without an await first (lib/photostripShare).
  const handleDownload = () => {
    if (!resultBlobRef.current) return;
    saveImage({
      blob: resultBlobRef.current,
      url: resultUrlRef.current,
      filename: `armeniaca-photostrip-${Date.now()}.jpg`,
      title: 'Armeniaca Photostrip',
      ios: isIos,
    });
  };

  const handleShare = () => {
    if (!resultBlobRef.current) return;
    shareImage({
      blob: resultBlobRef.current,
      filename: 'armeniaca-photostrip.jpg',
      title: SHARE_TITLE,
      pageLink: pageUrl('/photostrip'),
    });
  };

  const handleSaveSingle = (i) => {
    if (!singles[i]) return;
    saveImage({
      blob: singles[i],
      filename: `armeniaca-foto-${i + 1}-${Date.now()}.jpg`,
      title: 'Armeniaca Photostrip',
      ios: isIos,
    });
  };

  const handleRetry = () => {
    clearTimeout(timerRef.current);
    streamTokenRef.current++; // a camera still starting is dropped when it arrives
    singlesTokenRef.current++; // single photos still being made are dropped
    stopCamera();
    if (resultUrlRef.current) {
      URL.revokeObjectURL(resultUrlRef.current);
      resultUrlRef.current = null;
    }
    resultBlobRef.current = null;
    setNotice(null);
    setResultUrl(null);
    setSingles([]);
    setShotsTaken(0);
    setShotPreviews([]);
    setCountdown(null);
    setFlash(false);
    setSelectedFilter('none');
    setPhase('idle');
    // Keep the frame, shotCount and inputMode so user doesn't have to reselect
  };

  // Leave the camera: a retake goes back to where it came from, a full
  // session back to the start.
  const handleCancelCamera = () => {
    if (retakeSlotRef.current === null) {
      handleRetry();
      return;
    }
    clearTimeout(timerRef.current);
    streamTokenRef.current++;
    stopCamera();
    retakeSlotRef.current = null;
    setCountdown(null);
    setPhase(returnPhaseRef.current);
  };

  // Gallery phase: count of filled slots
  const gallerySlotsFilledCount = shotPreviews.filter(Boolean).length;
  // Frames the photos already taken also fit, for "Ganti bingkai" on the result.
  const resultFrames = framesFor(FRAMES, shotCount);

  // ─────────────────────────────────────────────────────────────────────────
  return (
    <main
      className="min-h-screen flex flex-col items-center pt-28 pb-10 px-4"
      style={{ backgroundColor: 'var(--retro-bg-primary)' }}
    >
      <Helmet>
        <title>Web Photobox · Armeniaca</title>
        <meta name="robots" content="noindex, nofollow" />
      </Helmet>

      {/* Hidden canvas for compositing */}
      <canvas ref={canvasRef} className="hidden" />

      {/* Hidden file input for gallery mode */}
      <input
        ref={galleryInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleGalleryFile}
      />

      {/* Header */}
      <div className="text-center mb-8">
        <h1 className="font-serif text-3xl mb-1" style={{ color: 'var(--retro-text-primary)' }}>
          Web Photobox
        </h1>
        <p className="text-sm" style={{ color: 'var(--retro-text-secondary)' }}>
          HarmoniKebaikan × Armeniaca
        </p>
      </div>

      {notice && (
        <p role="alert" className="text-sm text-red-600 text-center max-w-xs mb-5">{notice}</p>
      )}

      {/* ── IDLE ─────────────────────────────────────────────────────────── */}
      {phase === 'idle' && (
        <div className="flex flex-col items-center gap-5 max-w-sm w-full">
          <div className="flex flex-col items-center gap-1 w-full">
            <FramePicker frames={FRAMES} selectedId={frame.id} onSelect={handleSelectFrame} />
            <FrameCredit frame={frame} />
          </div>

          {/* Shot count selector: the counts this frame offers */}
          <div className="flex flex-col items-center gap-2 w-full">
            <span className="text-xs" style={{ color: 'var(--retro-text-muted)' }}>Jumlah foto</span>
            <div className="flex gap-2">
              {frame.shots.map(n => (
                <Chip key={n} selected={shotCount === n} onClick={() => setShotCount(n)}>
                  {n} foto
                </Chip>
              ))}
            </div>
          </div>

          {/* Input mode selector */}
          <div className="flex flex-col items-center gap-2 w-full">
            <span className="text-xs" style={{ color: 'var(--retro-text-muted)' }}>Mode</span>
            <div className="flex gap-2">
              {[
                { key: 'camera',  label: 'Kamera' },
                { key: 'gallery', label: 'Dari Galeri' },
                { key: 'combo',   label: 'Combo' },
              ].map(({ key, label }) => (
                <Chip key={key} selected={inputMode === key} onClick={() => setInputMode(key)}>
                  {label}
                </Chip>
              ))}
            </div>
          </div>

          <p className="text-sm text-center leading-relaxed max-w-xs" style={{ color: 'var(--retro-text-secondary)' }}>
            {inputMode === 'gallery'
              ? <>Pilih <strong>{shotCount} foto</strong> dari galeri untuk dimasukkan ke bingkai.</>
              : inputMode === 'combo'
              ? <>Tiap slot bisa kamu isi dari <strong>kamera</strong> atau <strong>galeri</strong> — bebas campur sesuai keinginan.</>
              : <>Abadikan momen bersama bingkai pilihanmu.<br />Ambil <strong>{shotCount} foto</strong> — hasilnya langsung bisa kamu download!</>
            }
          </p>

          <p className="text-[11px] text-center" style={{ color: 'var(--retro-text-muted)' }}>
            Foto diproses di perangkatmu dan tidak diunggah ke mana pun.
          </p>

          <button
            onClick={handleStart}
            className="min-h-11 px-8 rounded-full font-semibold text-sm transition hover:opacity-90 active:scale-95"
            style={{ backgroundColor: 'var(--retro-burgundy)', color: 'var(--retro-cream)' }}
          >
            Mulai
          </button>

          <Link
            to="/photostrip/bareng"
            className="min-h-11 inline-flex items-center text-center text-xs underline px-2"
            style={{ color: 'var(--retro-text-secondary)' }}
          >
            Mau foto bareng teman dari HP masing-masing? Coba Foto Bareng
          </Link>
        </div>
      )}

      {/* ── CAMERA ───────────────────────────────────────────────────────── */}
      {phase === 'camera' && (
        <div className="flex flex-col items-center gap-3 w-full max-w-lg">
          {/* Progress dots */}
          <div className="flex items-center gap-2">
            {Array.from({ length: shotCount }, (_, i) => (
              <div
                key={i}
                className="w-3 h-3 rounded-full border-2 transition-colors duration-300"
                style={{
                  borderColor: 'var(--retro-burgundy)',
                  backgroundColor: i < shotsTaken ? 'var(--retro-burgundy)' : 'transparent',
                }}
              />
            ))}
            <span className="ml-2 text-sm" style={{ color: 'var(--retro-text-secondary)' }}>
              Foto {Math.min(shotsTaken + 1, shotCount)} / {shotCount}
              {retakeSlotRef.current !== null && ` — ulangi slot ${retakeSlotRef.current + 1}`}
            </span>
          </div>

          {/* Camera viewport: the shape of a frame window, so the photo shows what you saw */}
          <div
            className="relative w-full bg-black rounded-xl overflow-hidden shadow-lg"
            style={{ aspectRatio: aspect }}
          >
            <video
              ref={videoRef}
              autoPlay playsInline muted
              className="w-full h-full object-cover"
              style={{ transform: facingMode === 'user' ? 'scaleX(-1)' : 'none' }}
            />

            {/* Low light: a hint, never a block */}
            <div role="status" className="absolute top-3 inset-x-0 flex justify-center px-3 pointer-events-none">
              {lowLight && (
                <span className="px-3 py-1.5 rounded-full text-xs font-medium bg-black/65 text-white text-center">
                  Cahaya kurang, coba hadap ke lampu
                </span>
              )}
            </div>

            {/* Countdown */}
            {countdown !== null && (
              <div className="absolute inset-0 flex items-center justify-center bg-black/30">
                <span
                  ref={countdownElRef}
                  className="text-white font-bold select-none text-[5rem] sm:text-[7rem]"
                  style={{ lineHeight: 1, textShadow: '0 2px 20px #000c' }}
                >
                  {countdown}
                </span>
              </div>
            )}

            {/* Flash */}
            {flash && <div className="absolute inset-0 bg-white pointer-events-none" />}

            {/* Flip camera button */}
            <button
              onClick={handleFlip}
              className="absolute bottom-2 right-2 p-3 rounded-full bg-black/40 text-white hover:bg-black/60 transition active:scale-90"
              aria-label="Balik kamera"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M1 4v6h6"/><path d="M23 20v-6h-6"/>
                <path d="M20.49 9A9 9 0 0 0 5.64 5.64L1 10m22 4l-4.64 4.36A9 9 0 0 1 3.51 15"/>
              </svg>
            </button>
          </div>

          {/* Live thumbnails */}
          <div className="grid gap-2 w-full" style={{ gridTemplateColumns: `repeat(${shotCount}, minmax(0, 1fr))` }}>
            {Array.from({ length: shotCount }, (_, i) => (
              <div
                key={i}
                className="rounded-lg overflow-hidden border-2 transition-colors"
                style={{
                  aspectRatio: aspect,
                  borderColor: i < shotsTaken ? 'var(--retro-burgundy)' : 'var(--retro-border)',
                  backgroundColor: 'var(--retro-bg-secondary)',
                }}
              >
                {shotPreviews[i] ? (
                  <img src={shotPreviews[i]} alt={`Foto ${i + 1}`} className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    <span className="text-xs" style={{ color: 'var(--retro-text-muted)' }}>{i + 1}</span>
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Manual shutter button */}
          <button
            onClick={handleManualShutter}
            disabled={flash}
            className="w-14 h-14 rounded-full border-4 flex items-center justify-center transition active:scale-90 disabled:opacity-40"
            style={{ borderColor: 'var(--retro-burgundy)', backgroundColor: 'var(--retro-cream)' }}
            aria-label="Foto sekarang"
          >
            <div className="w-9 h-9 rounded-full" style={{ backgroundColor: 'var(--retro-burgundy)' }} />
          </button>

          <p className="text-xs text-center" style={{ color: 'var(--retro-text-muted)' }}>
            Tekan tombol di atas untuk foto sekarang, atau tunggu hitungan mundur
          </p>
          <TextButton onClick={handleCancelCamera}>Batal</TextButton>
        </div>
      )}

      {/* ── GALLERY ──────────────────────────────────────────────────────── */}
      {phase === 'gallery' && (
        <div className="flex flex-col items-center gap-5 w-full max-w-sm">
          <div className="text-center">
            <p className="text-sm font-medium" style={{ color: 'var(--retro-text-primary)' }}>
              Pilih {shotCount} foto dari galeri
            </p>
            <p className="text-xs mt-0.5" style={{ color: 'var(--retro-text-muted)' }}>
              {gallerySlotsFilledCount} / {shotCount} foto dipilih
            </p>
          </div>

          {/* Upload slots grid */}
          <div className="grid gap-3 w-full" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
            {Array.from({ length: shotCount }, (_, i) => (
              <div key={i} className="flex flex-col items-center">
                <button
                  onClick={() => openGalleryPicker(i)}
                  className="w-full rounded-lg overflow-hidden border-2 transition hover:opacity-80 flex items-center justify-center"
                  style={{
                    aspectRatio: aspect,
                    borderColor: shotPreviews[i] ? 'var(--retro-burgundy)' : 'var(--retro-border)',
                    backgroundColor: 'var(--retro-bg-secondary)',
                  }}
                  aria-label={shotPreviews[i] ? `Ganti foto ${i + 1}` : `Pilih foto ${i + 1}`}
                >
                  {shotPreviews[i] ? (
                    <img src={shotPreviews[i]} alt={`Foto ${i + 1}`} className="w-full h-full object-cover" />
                  ) : (
                    <svg xmlns="http://www.w3.org/2000/svg" className="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" style={{ color: 'var(--retro-text-muted)' }}>
                      <rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/>
                      <path d="M21 15l-5-5L5 21"/>
                    </svg>
                  )}
                </button>
                {shotPreviews[i] ? (
                  <button
                    onClick={() => openGalleryPicker(i)}
                    className="min-h-11 px-3 text-[11px] underline hover:opacity-70 transition"
                    style={{ color: 'var(--retro-text-secondary)' }}
                  >
                    Ganti
                  </button>
                ) : (
                  <span className="min-h-11 flex items-center text-[11px]" style={{ color: 'var(--retro-text-muted)' }}>
                    Slot {i + 1}
                  </span>
                )}
              </div>
            ))}
          </div>

          <button
            onClick={() => setPhase('review')}
            disabled={gallerySlotsFilledCount < shotCount}
            className="w-full min-h-11 rounded-full font-semibold text-sm transition hover:opacity-90 active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed"
            style={{ backgroundColor: 'var(--retro-burgundy)', color: 'var(--retro-cream)' }}
          >
            Lanjut →
          </button>
          <TextButton onClick={handleRetry}>Mulai ulang</TextButton>
        </div>
      )}

      {/* ── COMBO ────────────────────────────────────────────────────────── */}
      {phase === 'combo' && (
        <div className="flex flex-col items-center gap-5 w-full max-w-sm">
          <div className="text-center">
            <p className="text-sm font-medium" style={{ color: 'var(--retro-text-primary)' }}>
              Pilih sumber tiap foto
            </p>
            <p className="text-xs mt-0.5" style={{ color: 'var(--retro-text-muted)' }}>
              {gallerySlotsFilledCount} / {shotCount} slot terisi · tap slot kosong untuk mengisi
            </p>
          </div>

          <div className="grid gap-3 w-full" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
            {Array.from({ length: shotCount }, (_, i) => (
              <div key={i} className="flex flex-col gap-1">
                {shotPreviews[i] ? (
                  /* Filled slot — show preview + two replace buttons */
                  <>
                    <div
                      className="w-full rounded-lg overflow-hidden border-2"
                      style={{ aspectRatio: aspect, borderColor: 'var(--retro-burgundy)' }}
                    >
                      <img src={shotPreviews[i]} alt={`Foto ${i + 1}`} className="w-full h-full object-cover" />
                    </div>
                    <div className="flex gap-1">
                      <button
                        onClick={() => handleComboCamera(i)}
                        className="flex-1 min-h-11 rounded border transition hover:opacity-80 flex items-center justify-center"
                        style={{ borderColor: 'var(--retro-border-dark)', color: 'var(--retro-text-secondary)' }}
                        aria-label={`Ganti slot ${i + 1} via kamera`}
                      >
                        <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/>
                        </svg>
                      </button>
                      <button
                        onClick={() => openGalleryPicker(i)}
                        className="flex-1 min-h-11 rounded border transition hover:opacity-80 flex items-center justify-center"
                        style={{ borderColor: 'var(--retro-border-dark)', color: 'var(--retro-text-secondary)' }}
                        aria-label={`Ganti slot ${i + 1} via galeri`}
                      >
                        <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="M21 15l-5-5L5 21"/>
                        </svg>
                      </button>
                    </div>
                  </>
                ) : (
                  /* Empty slot — two stacked action buttons, each 44 px tall */
                  <div
                    className="w-full rounded-lg border-2 flex flex-col overflow-hidden"
                    style={{ borderColor: 'var(--retro-border)', backgroundColor: 'var(--retro-bg-secondary)' }}
                  >
                    <button
                      onClick={() => handleComboCamera(i)}
                      className="min-h-11 flex items-center justify-center gap-1.5 border-b transition hover:bg-black/5 active:scale-95"
                      style={{ borderColor: 'var(--retro-border)', color: 'var(--retro-text-secondary)' }}
                      aria-label={`Foto slot ${i + 1} via kamera`}
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                        <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/>
                      </svg>
                      <span className="text-[10px]">Kamera</span>
                    </button>
                    <button
                      onClick={() => openGalleryPicker(i)}
                      className="min-h-11 flex items-center justify-center gap-1.5 transition hover:bg-black/5 active:scale-95"
                      style={{ color: 'var(--retro-text-secondary)' }}
                      aria-label={`Foto slot ${i + 1} via galeri`}
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                        <rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="M21 15l-5-5L5 21"/>
                      </svg>
                      <span className="text-[10px]">Galeri</span>
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>

          <button
            onClick={() => setPhase('review')}
            disabled={gallerySlotsFilledCount < shotCount}
            className="w-full min-h-11 rounded-full font-semibold text-sm transition hover:opacity-90 active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed"
            style={{ backgroundColor: 'var(--retro-burgundy)', color: 'var(--retro-cream)' }}
          >
            Lanjut →
          </button>
          <TextButton onClick={handleRetry}>Mulai ulang</TextButton>
        </div>
      )}

      {/* ── REVIEW ───────────────────────────────────────────────────────── */}
      {phase === 'review' && (
        <div className="flex flex-col items-center gap-5 w-full max-w-sm">
          <div className="text-center">
            <p className="text-sm font-medium" style={{ color: 'var(--retro-text-primary)' }}>
              Cek foto kamu
            </p>
            <p className="text-xs mt-0.5" style={{ color: 'var(--retro-text-muted)' }}>
              {swapIndex !== null
                ? 'Pilih foto lain untuk menukar posisi'
                : 'Ketuk foto untuk menukar urutan'}
            </p>
          </div>

          {/* Thumbnail slots — tappable for swap */}
          <div className="grid gap-2 w-full" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
            {Array.from({ length: shotCount }, (_, i) => {
              const isSelected  = swapIndex === i;
              const isSwapReady = swapIndex !== null && !isSelected;
              return (
                <div key={i} className="flex flex-col items-center">
                  {/* Tappable thumbnail */}
                  <button
                    onClick={() => handleSwapSlot(i)}
                    className="relative w-full rounded-lg overflow-hidden border-2 transition-all active:scale-95"
                    style={{
                      aspectRatio: aspect,
                      borderColor: isSelected
                        ? 'var(--retro-gold-light, #d4a843)'
                        : isSwapReady
                        ? 'var(--retro-burgundy)'
                        : 'var(--retro-border)',
                      boxShadow: isSelected ? '0 0 0 2px var(--retro-gold-light, #d4a843)' : 'none',
                    }}
                    aria-label={isSelected ? `Foto ${i + 1} dipilih` : `Tukar dengan foto ${i + 1}`}
                  >
                    {shotPreviews[i] && (
                      <img
                        src={shotPreviews[i]}
                        alt={`Foto ${i + 1}`}
                        className="w-full h-full object-cover transition-opacity"
                        style={{
                          filter: FILTERS[selectedFilter].css,
                          opacity: isSwapReady ? 0.6 : 1,
                        }}
                      />
                    )}
                    {/* Selected overlay */}
                    {isSelected && (
                      <div className="absolute inset-0 bg-black/25 flex items-center justify-center">
                        <svg xmlns="http://www.w3.org/2000/svg" className="w-6 h-6 text-white drop-shadow" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                          <path d="M7 16V4m0 0L3 8m4-4l4 4M17 8v12m0 0l4-4m-4 4l-4-4" strokeLinecap="round" strokeLinejoin="round"/>
                        </svg>
                      </div>
                    )}
                    {/* Swap-target overlay */}
                    {isSwapReady && (
                      <div className="absolute inset-0 flex items-center justify-center">
                        <span className="text-white text-[10px] font-bold drop-shadow-md bg-black/30 rounded px-1">Tukar</span>
                      </div>
                    )}
                  </button>

                  {/* Retake / replace — hidden during swap mode */}
                  {swapIndex === null && (
                    <button onClick={() => handleRetakeSlot(i)} className="min-h-11 flex items-center px-2">
                      <span
                        className="text-[11px] px-2.5 py-0.5 rounded-full border transition hover:opacity-80"
                        style={{ borderColor: 'var(--retro-border-dark)', color: 'var(--retro-text-secondary)' }}
                      >
                        {inputMode === 'camera' ? 'Ulangi' : 'Ganti'}
                      </span>
                    </button>
                  )}
                </div>
              );
            })}
          </div>

          {/* Cancel swap hint */}
          {swapIndex !== null && (
            <TextButton onClick={() => setSwapIndex(null)}>Batalkan pilihan</TextButton>
          )}

          {/* Filter selector — hidden during swap mode */}
          {swapIndex === null && (
            <div className="flex flex-col items-center gap-2 w-full">
              <span className="text-xs" style={{ color: 'var(--retro-text-muted)' }}>Filter</span>
              <div className="flex gap-2 flex-wrap justify-center">
                {Object.entries(FILTERS).map(([key, { label }]) => (
                  <Chip key={key} selected={selectedFilter === key} onClick={() => setSelectedFilter(key)}>
                    {label}
                  </Chip>
                ))}
              </div>
            </div>
          )}

          <button
            onClick={handleBuildStrip}
            disabled={swapIndex !== null || isCompositing}
            className="w-full min-h-11 rounded-full font-semibold text-sm transition hover:opacity-90 active:scale-95 disabled:opacity-30 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            style={{ backgroundColor: 'var(--retro-burgundy)', color: 'var(--retro-cream)' }}
          >
            {isCompositing ? (
              <>
                <svg className="w-4 h-4 animate-spin" viewBox="0 0 24 24" fill="none">
                  <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" strokeDasharray="31.4" strokeDashoffset="10" strokeLinecap="round"/>
                </svg>
                Memproses…
              </>
            ) : 'Buat Strip'}
          </button>
          <TextButton onClick={handleRetry}>Mulai ulang</TextButton>
        </div>
      )}

      {/* ── RESULT ───────────────────────────────────────────────────────── */}
      {phase === 'result' && resultUrl && (
        <div className="flex flex-col items-center gap-5 w-full max-w-xs">

          {/* Strip image with compositing overlay; a one-strip frame is tall, so it is capped by the screen height */}
          <div className="relative w-full flex justify-center">
            <img
              ref={resultImgRef}
              src={resultUrl}
              alt="Hasil photostrip kamu"
              className="max-w-full rounded-xl shadow-lg"
              style={{ maxHeight: '70vh', opacity: isCompositing ? 0.4 : 1, transition: 'opacity 0.2s' }}
            />
            {isCompositing && (
              <div className="absolute inset-0 flex items-center justify-center rounded-xl">
                <svg className="w-8 h-8 animate-spin" viewBox="0 0 24 24" fill="none"
                  style={{ color: 'var(--retro-burgundy)' }}>
                  <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3"
                    strokeDasharray="31.4" strokeDashoffset="10" strokeLinecap="round"/>
                </svg>
              </div>
            )}
          </div>
          <FrameCredit frame={frame} />

          {/* Filter selector */}
          <div className="flex flex-col items-center gap-2 w-full">
            <span className="text-xs" style={{ color: 'var(--retro-text-muted)' }}>Ganti filter</span>
            <div className="flex gap-2 flex-wrap justify-center">
              {Object.entries(FILTERS).map(([key, { label }]) => (
                <Chip key={key} selected={selectedFilter === key} onClick={() => handleResultFilterChange(key)} disabled={isCompositing}>
                  {label}
                </Chip>
              ))}
            </div>
          </div>

          {/* Frame selector: frames that take as many photos */}
          {resultFrames.length > 1 && (
            <div className="flex flex-col items-center gap-2 w-full">
              <span className="text-xs" style={{ color: 'var(--retro-text-muted)' }}>Ganti bingkai</span>
              <div className="flex gap-2 flex-wrap justify-center">
                {resultFrames.map(f => (
                  <Chip key={f.id} selected={f.id === frame.id} onClick={() => handleResultFrameChange(f.id)} disabled={isCompositing}>
                    {f.name}
                  </Chip>
                ))}
              </div>
            </div>
          )}

          <p className="text-xs text-center" style={{ color: 'var(--retro-text-muted)' }}>
            {isIos
              ? 'Tekan Download lalu pilih "Simpan Gambar", atau tekan lama gambarnya'
              : 'Tekan Download untuk menyimpan ke perangkat'}
          </p>
          <div className="flex gap-2 w-full">
            <button
              onClick={handleDownload}
              disabled={isCompositing}
              className="flex-1 min-h-11 rounded-full font-semibold text-sm transition hover:opacity-90 active:scale-95 disabled:opacity-40"
              style={{ backgroundColor: 'var(--retro-burgundy)', color: 'var(--retro-cream)' }}
            >
              Download
            </button>
            {canShare && (
              <button
                onClick={handleShare}
                disabled={isCompositing}
                className="flex-1 min-h-11 rounded-full font-semibold text-sm border-2 transition hover:opacity-80 active:scale-95 disabled:opacity-40"
                style={{ borderColor: 'var(--retro-burgundy)', color: 'var(--retro-burgundy)' }}
              >
                Bagikan
              </button>
            )}
          </div>

          {/* Single photos, each with the filter, in the shape of a window */}
          <div className="flex flex-col items-center gap-2 w-full">
            <span className="text-xs text-center" style={{ color: 'var(--retro-text-muted)' }}>
              Simpan satu per satu: ketuk fotonya
            </span>
            <div className="grid gap-2 w-full" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
              {Array.from({ length: shotCount }, (_, i) => (
                <button
                  key={i}
                  onClick={() => handleSaveSingle(i)}
                  disabled={!singles[i] || isCompositing}
                  aria-label={`Simpan foto ${i + 1}`}
                  className="relative w-full rounded-lg overflow-hidden border-2 transition active:scale-95 disabled:opacity-50"
                  style={{ aspectRatio: aspect, borderColor: 'var(--retro-border)' }}
                >
                  {shotPreviews[i] && (
                    <img
                      src={shotPreviews[i]}
                      alt=""
                      className="w-full h-full object-cover"
                      style={{ filter: FILTERS[selectedFilter].css }}
                    />
                  )}
                  <span className="absolute bottom-1 right-1 w-7 h-7 rounded-full bg-black/55 text-white flex items-center justify-center">
                    <DownloadIcon />
                  </span>
                </button>
              ))}
            </div>
          </div>

          <TextButton onClick={handleRetry}>Foto ulang</TextButton>
        </div>
      )}
    </main>
  );
}
