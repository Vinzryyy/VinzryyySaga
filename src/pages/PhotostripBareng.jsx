/**
 * Foto Bareng (/photostrip/bareng): up to four fans, each on their own phone,
 * in one photostrip, one window each.
 *
 *  - One person makes a room and shares its 8-character code (or link);
 *    the others join with it. The strip goes in join order (slot order).
 *  - The Realtime Database, with anonymous sign-in, only connects the phones:
 *    who is in the room, the frame and shutter the host calls, and the WebRTC
 *    offers and answers (lib/photostripRoomDb, rules in database.rules.json).
 *  - The phones connect straight to each other (lib/photostripMesh) and send
 *    each other their photos. Photos never go to the database or any server.
 *  - When the host calls the shot, every phone counts down 3-2-1 to the same
 *    moment on the database server's clock, takes its own photo and sends it
 *    to the others. Each phone builds the same strip from all of them
 *    (lib/photostripCompose, as /photostrip does).
 *  - A pair that can't connect within 15 s is named on screen with a hint to
 *    try Wi-Fi (STUN only for now: lib/photostripIce).
 *  - Rooms count as gone after 2 hours; the host's "Akhiri sesi", or the host
 *    leaving the page, deletes the room.
 */

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import Seo from '../components/Seo';
import FramePicker, { FrameCredit } from '../components/photostrip/FramePicker';
import { FRAMES } from '../data/photostripFrames';
import { isFirebaseConfigured } from '../lib/firebase';
import { PAGES, pageUrl } from '../lib/pageMeta';
import { cameraErrorMessage, isIosDevice, openCamera, playShutter, useLowLightHint } from '../lib/photostripCamera';
import { blobToImage, canvasToBlob, captureVideoFrame, drawStrip, encodeJpeg, loadFrameAssets } from '../lib/photostripCompose';
import { FILTERS } from '../lib/photostripFilters';
import { getIceServers } from '../lib/photostripIce';
import { framesFor, slotMapFor, windowAspect } from '../lib/photostripLayout';
import { createMesh } from '../lib/photostripMesh';
import {
  MAX_MEMBERS, SHOT_LEAD_MS, countdownShows, formatRoomCode, isRoomCode, isRoomFresh, meshReady, missingLinks, nextTickIn,
  normalizeRoomCode, parseOrder, roomFrame, roomLink, roomMembers, slotString,
} from '../lib/photostripRoom';
import {
  callShot, createRoom, endRoom, joinRoom, keepSlot, leaveRoom, publishOk, sendSignal, setRoomFrame,
  sweepExpiredRooms, watchClockOffset, watchInbox, watchRoom,
} from '../lib/photostripRoomDb';
import { saveImage, shareImage } from '../lib/photostripShare';
import { countPlay } from '../lib/playCounter';

// The page's entry in PAGES once it is added; until then, enough for a right canonical link.
const META = PAGES.photostripBareng ?? { path: '/photostrip/bareng', title: 'Foto Bareng', noindex: true };
const PHOTO_MAX_SIDE = 1280;    // each phone's photo, as sent to the others: plenty for a window, 100–300 KB
const COLLECT_WARN_MS = 20_000; // photos not all in by then: say whose are missing
const SHARE_TITLE = 'Foto Bareng · Armeniaca';
const WEBRTC_OK = typeof window !== 'undefined' && typeof window.RTCPeerConnection === 'function';

const JOIN_ERRORS = {
  missing: 'Ruangan dengan kode itu tidak ada. Cek lagi kodenya, atau minta temanmu membuat ruangan baru.',
  expired: 'Ruangan itu sudah lewat 2 jam dan ditutup. Minta temanmu membuat ruangan baru.',
  full: `Ruangan itu sudah penuh (${MAX_MEMBERS} orang).`,
};

const PEER_LABELS = {
  open: { text: 'Tersambung', color: 'var(--retro-brown-dark)', bg: 'var(--retro-parchment)' },
  connecting: { text: 'Menyambung…', color: 'var(--retro-text-muted)', bg: 'transparent' },
  failed: { text: 'Belum tersambung', color: '#9B1C1C', bg: '#FBE4E4' },
};

/** 'Orang 1, Orang 3 dan Orang 4' */
const joinNames = (names) => (names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} dan ${names.at(-1)}`);

function Spinner({ className = 'w-4 h-4' }) {
  return (
    <svg className={`${className} animate-spin`} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" strokeDasharray="31.4" strokeDashoffset="10" strokeLinecap="round"/>
    </svg>
  );
}

function PrimaryButton({ onClick, disabled, children, type = 'button' }) {
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className="w-full min-h-11 px-5 rounded-full font-semibold text-sm transition hover:opacity-90 active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2"
      style={{ backgroundColor: 'var(--retro-burgundy)', color: 'var(--retro-cream)' }}
    >
      {children}
    </button>
  );
}

function SecondaryButton({ onClick, disabled, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="flex-1 min-h-11 px-4 rounded-full font-semibold text-sm border-2 transition hover:opacity-80 active:scale-95 disabled:opacity-40"
      style={{ borderColor: 'var(--retro-burgundy)', color: 'var(--retro-burgundy)' }}
    >
      {children}
    </button>
  );
}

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

const PrivacyNote = ({ className = '' }) => (
  <p className={`text-[11px] leading-relaxed text-center ${className}`} style={{ color: 'var(--retro-text-muted)' }}>
    Foto dikirim langsung dari HP ke HP (peer-to-peer) dan tidak pernah disimpan di server.
    Server hanya menyambungkan HP kalian; ruangan dihapus saat sesi selesai dan tutup sendiri setelah 2 jam.
  </p>
);

// ────────────────────────────────────────────────────────────────────────────
export default function PhotostripBarengPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [codeInput, setCodeInput] = useState(() => {
    const code = normalizeRoomCode(searchParams.get('kode'));
    return code ? formatRoomCode(code) : '';
  });
  const [phase, setPhase]           = useState('start'); // 'start' | 'room' | 'ended'
  const [busy, setBusy]             = useState(false);
  const [notice, setNotice]         = useState(null);
  const [endedNote, setEndedNote]   = useState(null);
  const [session, setSession]       = useState(null);    // { code, uid, slot, isHost }
  const [room, setRoom]             = useState(null);    // the room as the database has it
  const [peerStates, setPeerStates] = useState({});      // slot → 'connecting' | 'open' | 'failed'
  const [liveStream, setLiveStream] = useState(null);
  const [facingMode, setFacingMode] = useState('user');
  const [stage, setStage]           = useState('lobby'); // 'lobby' | 'countdown' | 'collecting' | 'result'
  const [countdown, setCountdown]   = useState(null);    // 'ready' | 3 | 2 | 1 | null
  const [flash, setFlash]           = useState(false);
  const [roundOrder, setRoundOrder] = useState(null);    // slots in this round, in strip order
  const [received, setReceived]     = useState([]);      // slots whose photo for this round is in
  const [waitingLong, setWaitingLong] = useState(false);
  const [roundNote, setRoundNote]   = useState(null);
  const [result, setResult]         = useState(null);    // { url, frameId } of the strip
  const [filter, setFilter]         = useState('none');
  const [composing, setComposing]   = useState(false);
  const [copied, setCopied]         = useState(null);    // 'code' | 'link', for a moment after copying
  const [canShare, setCanShare]     = useState(false);

  const videoRef        = useRef(null);
  const streamRef       = useRef(null);
  const canvasRef       = useRef(null);
  const sessionRef      = useRef(null);
  const roomRef         = useRef(null);
  const meshRef         = useRef(null);
  const offsetRef       = useRef(0);          // database server clock minus this one, ms
  const offsetKnownRef  = useRef(false);      // …once the database has said so
  const stopsRef        = useRef([]);         // unsubscribes and stop()s for the room
  const roundRef        = useRef(null);       // { round, order, photos: Map(slot → { img, url }) }
  const stashRef        = useRef(new Map());  // photos that arrived before their round's call: round → Map(slot → Blob)
  const handledRoundRef = useRef(0);
  const timerRef        = useRef(null);
  const warnTimerRef    = useRef(null);
  const resultBlobRef   = useRef(null);
  const resultUrlRef    = useRef(null);
  const lastOkRef       = useRef('');
  const facingModeRef   = useRef('user');
  const filterRef       = useRef('none');
  const frameIdRef      = useRef(null);       // the room's frame, kept after the room is gone for re-filtering
  // setSearchParams changes identity whenever the query does; the callbacks
  // below must not, or the leave-on-unmount effect would run its cleanup.
  const setSearchParamsRef = useRef(setSearchParams);
  useEffect(() => {
    setSearchParamsRef.current = setSearchParams;
  }, [setSearchParams]);

  const isIos = isIosDevice();
  const lowLight = useLowLightHint(videoRef, phase === 'room' && stage !== 'result');

  const members = roomMembers(room?.slots);
  const inRound = stage !== 'lobby' && roundOrder;
  const frame = roomFrame(FRAMES, room?.frame, inRound ? roundOrder.length : Math.max(2, members.length)) ?? FRAMES[0];
  const aspect = windowAspect(frame);

  useEffect(() => {
    setCanShare(typeof navigator.share === 'function');
  }, []);

  // ── Camera ────────────────────────────────────────────────────────────────
  const stopCamera = useCallback(() => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setLiveStream(null);
  }, []);

  const startCamera = useCallback(async (facing) => {
    const stream = await openCamera(facing);
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = stream;
    setLiveStream(stream);
  }, []);

  // Play the stream once the room's <video> is on the page.
  useEffect(() => {
    const video = videoRef.current;
    if (!video || !liveStream || video.srcObject === liveStream) return;
    video.srcObject = liveStream;
    video.play().catch(() => {});
  }, [liveStream, phase]);

  // The video is hidden on the result; make sure it plays again for the next countdown.
  useEffect(() => {
    if (stage === 'countdown') videoRef.current?.play().catch(() => {});
  }, [stage]);

  const handleFlip = async () => {
    const next = facingMode === 'user' ? 'environment' : 'user';
    try {
      await startCamera(next);
      facingModeRef.current = next;
      setFacingMode(next);
    } catch (err) {
      setNotice(cameraErrorMessage(err, { galleryHint: false }));
    }
  };

  // ── Leaving ───────────────────────────────────────────────────────────────
  const releaseRound = useCallback(() => {
    roundRef.current?.photos.forEach(({ url }) => URL.revokeObjectURL(url));
    roundRef.current = null;
  }, []);

  // Stops everything tied to the room on this phone (not the database writes).
  const teardown = useCallback(() => {
    clearTimeout(timerRef.current);
    clearTimeout(warnTimerRef.current);
    stopsRef.current.forEach((stop) => stop());
    stopsRef.current = [];
    meshRef.current?.close();
    meshRef.current = null;
    sessionRef.current = null;
    roomRef.current = null;
    stopCamera();
  }, [stopCamera]);

  const finish = useCallback((note, { forgetCode = false } = {}) => {
    teardown();
    setSession(null);
    setRoom(null);
    setPeerStates({});
    setCountdown(null);
    setStage((current) => (current === 'result' ? 'result' : 'lobby'));
    setEndedNote(note);
    setPhase('ended');
    if (forgetCode) setSearchParamsRef.current({}, { replace: true });
  }, [teardown]);

  // Leaving the page: the host deletes the room, a member frees their slot.
  // Best effort, since the page may be gone before the writes get out; the
  // slot also goes when the connection drops, and the room after 2 hours.
  useEffect(() => {
    const leaveOnExit = () => {
      const s = sessionRef.current;
      if (!s) return;
      // Stop keeping the slot first, or it would be written straight back.
      stopsRef.current.forEach((stop) => stop());
      stopsRef.current = [];
      (s.isHost ? endRoom(s.code) : leaveRoom(s.code, s.slot)).catch(() => {});
    };
    const onPageShow = (event) => {
      if (event.persisted && sessionRef.current) finish('Sesi terputus waktu halaman ini ditinggal. Gabung lagi dengan kodenya, ya.');
    };
    window.addEventListener('pagehide', leaveOnExit);
    window.addEventListener('pageshow', onPageShow);
    return () => {
      window.removeEventListener('pagehide', leaveOnExit);
      window.removeEventListener('pageshow', onPageShow);
      leaveOnExit();
      teardown();
      releaseRound();
      if (resultUrlRef.current) URL.revokeObjectURL(resultUrlRef.current);
    };
  }, [finish, releaseRound, teardown]);

  // A phone that slept comes back: try the pairs that failed meanwhile.
  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === 'visible') meshRef.current?.retryFailed();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, []);

  // ── The strip ─────────────────────────────────────────────────────────────
  const composeRound = useCallback(async (filterKey = filterRef.current) => {
    const current = roundRef.current;
    if (!current || current.order.some((slot) => !current.photos.has(slot))) return;
    const count = current.order.length;
    const stripFrame = roomFrame(FRAMES, frameIdRef.current, count);
    if (!stripFrame || !canvasRef.current) return;
    setComposing(true);
    try {
      const assets = await loadFrameAssets(stripFrame);
      // Let the spinner paint before the pixel work holds the page.
      await new Promise((res) => requestAnimationFrame(() => setTimeout(res, 0)));
      if (roundRef.current !== current || !canvasRef.current) return;
      const shots = current.order.map((slot) => current.photos.get(slot).img);
      drawStrip(canvasRef.current, stripFrame, assets, shots, FILTERS[filterKey].steps, slotMapFor(stripFrame, count));
      const blob = await canvasToBlob(canvasRef.current, 'image/jpeg', 0.95);
      if (roundRef.current !== current) return;
      const url = URL.createObjectURL(blob);
      if (resultUrlRef.current) URL.revokeObjectURL(resultUrlRef.current);
      resultBlobRef.current = blob;
      resultUrlRef.current = url;
      clearTimeout(warnTimerRef.current);
      setWaitingLong(false);
      setResult({ url, frameId: stripFrame.id });
      setStage('result');
    } catch {
      setNotice('Strip gagal dibuat. Periksa koneksi internetmu, lalu minta host menekan Foto lagi.');
    } finally {
      setComposing(false);
    }
  }, []);

  const addPhoto = useCallback(async (round, slot, blob) => {
    const current = roundRef.current;
    if (!current || current.round !== round || !current.order.includes(slot) || current.photos.has(slot)) return;
    let decoded;
    try {
      decoded = await blobToImage(blob);
    } catch {
      return; // not a photo; the wait message names who is missing
    }
    if (roundRef.current !== current || current.photos.has(slot)) {
      URL.revokeObjectURL(decoded.url);
      return;
    }
    current.photos.set(slot, decoded);
    setReceived([...current.photos.keys()]);
    composeRound();
  }, [composeRound]);

  // A photo from another phone. One for a round whose call hasn't reached us yet is kept for it.
  const onPhoto = useCallback((slot, { round, bytes }) => {
    const blob = new Blob([bytes], { type: 'image/jpeg' });
    const current = roundRef.current;
    if (current && round === current.round) {
      addPhoto(round, slot, blob);
    } else if (!current || round > current.round) {
      const stash = stashRef.current;
      if (!stash.has(round)) stash.set(round, new Map());
      stash.get(round).set(slot, blob);
      for (const old of [...stash.keys()]) if (old < round - 1) stash.delete(old);
    }
  }, [addPhoto]);

  const takeShot = useCallback(async (round) => {
    const s = sessionRef.current;
    const mesh = meshRef.current;
    const video = videoRef.current;
    const current = roundRef.current;
    if (!s || !mesh || current?.round !== round) return;
    if (!video || video.readyState < 2 || !video.videoWidth) {
      setNotice('Kamera belum siap, jadi fotomu belum terambil. Minta host menekan Foto lagi.');
      setStage('lobby');
      return;
    }
    const canvas = captureVideoFrame(video, facingModeRef.current === 'user');
    countPlay('photostrip'); // Foto Bareng counts as a photostrip play (once a day)
    playShutter();
    setFlash(true);
    setTimeout(() => setFlash(false), 170);
    setStage('collecting');
    warnTimerRef.current = setTimeout(() => {
      if (roundRef.current === current) setWaitingLong(true);
    }, COLLECT_WARN_MS);
    try {
      // Everyone builds the strip from the same JPEG bytes, this phone included.
      const blob = await encodeJpeg(canvas, PHOTO_MAX_SIDE, 0.85);
      const bytes = new Uint8Array(await blob.arrayBuffer());
      if (roundRef.current !== current) return;
      current.order.filter((slot) => slot !== s.slot).forEach((slot) => mesh.sendPhotoTo(slot, round, bytes));
      await addPhoto(round, s.slot, blob);
    } catch {
      setNotice('Fotomu gagal diproses. Minta host menekan Foto lagi.');
    }
  }, [addPhoto]);

  // The host called a shot: count down to it on the server's clock, then shoot.
  const startRound = useCallback((shot) => {
    const s = sessionRef.current;
    const order = parseOrder(shot.order);
    clearTimeout(timerRef.current);
    clearTimeout(warnTimerRef.current);
    releaseRound();
    roundRef.current = { round: shot.round, order, photos: new Map() };
    setRoundOrder(order);
    setReceived([]);
    setWaitingLong(false);
    if (!s || !order.includes(s.slot)) {
      setRoundNote('Teman-temanmu sedang berfoto. Kamu ikut di foto berikutnya.');
      return;
    }
    setRoundNote(null);
    setNotice(null);
    setStage('countdown');
    const early = stashRef.current.get(shot.round);
    stashRef.current.delete(shot.round);
    early?.forEach((blob, slot) => addPhoto(shot.round, slot, blob));
    const tick = () => {
      if (roundRef.current?.round !== shot.round) return;
      const left = shot.at - (Date.now() + offsetRef.current);
      const shows = countdownShows(left);
      if (shows === 'shoot') {
        setCountdown(null);
        takeShot(shot.round);
        return;
      }
      setCountdown(shows);
      timerRef.current = setTimeout(tick, nextTickIn(left));
    };
    tick();
  }, [addPhoto, releaseRound, takeShot]);

  // ── The room ──────────────────────────────────────────────────────────────
  const publishMyOk = useCallback(() => {
    const s = sessionRef.current;
    const mesh = meshRef.current;
    if (!s || !mesh) return;
    const ok = slotString(mesh.openSlots());
    if (ok === lastOkRef.current) return;
    lastOkRef.current = ok;
    publishOk(s.code, s.slot, ok).catch(() => {});
  }, []);

  const handleRoom = useCallback((value) => {
    const s = sessionRef.current;
    if (!s) return;
    if (!value) {
      finish(
        s.isHost ? 'Ruangan sudah ditutup.' : 'Sesi sudah diakhiri host. Strip yang sudah jadi masih bisa kamu simpan.',
        { forgetCode: true },
      );
      return;
    }
    // Past 2 hours the rules refuse the room's writes; say so rather than stall.
    // (Only on the server's clock: a phone's own can be hours off.)
    if (offsetKnownRef.current && !isRoomFresh(value.createdAt, Date.now() + offsetRef.current)) {
      finish('Ruangan ini sudah lewat 2 jam, jadi ditutup. Buat ruangan baru untuk foto lagi, ya.', { forgetCode: true });
      return;
    }
    roomRef.current = value;
    frameIdRef.current = value.frame ?? null;
    setRoom(value);
    meshRef.current?.syncMembers(roomMembers(value.slots));
    const shot = value.shot;
    if (shot && Number.isInteger(shot.round) && shot.round > handledRoundRef.current && Number.isFinite(shot.at)) {
      handledRoundRef.current = shot.round;
      startRound(shot);
    }
  }, [finish, startRound]);

  const enterRoom = useCallback(({ code, uid, slot, isHost, room: joined }) => {
    const s = { code, uid, slot, isHost };
    sessionRef.current = s;
    // A shot called before we came isn't ours to take.
    handledRoundRef.current = joined?.shot?.round ?? 0;
    lastOkRef.current = '';
    stashRef.current = new Map();
    meshRef.current = createMesh({
      selfSlot: slot,
      selfUid: uid,
      sendSignal: (toSlot, message) => sendSignal(code, slot, uid, toSlot, message),
      getIceServers,
      onPeerState: (peerSlot, state) => {
        setPeerStates((prev) => {
          const next = { ...prev };
          if (state === 'gone') delete next[peerSlot];
          else next[peerSlot] = state;
          return next;
        });
        publishMyOk();
      },
      onPhoto,
    });
    stopsRef.current = [
      watchClockOffset((offset) => {
        offsetRef.current = offset;
        offsetKnownRef.current = true;
      }),
      watchRoom(code, handleRoom),
      watchInbox(code, slot, (inbox) => meshRef.current?.handleSignals(inbox)),
      keepSlot(code, slot, uid, () => lastOkRef.current, () => {
        finish('Tempatmu di ruangan ini sudah diambil orang lain. Gabung lagi dengan kodenya, ya.');
      }),
    ];
    setSession(s);
    setPeerStates({});
    setResult(null);
    setRoundNote(null);
    setStage('lobby');
    setPhase('room');
    setSearchParamsRef.current({ kode: code }, { replace: true });
  }, [finish, handleRoom, onPhoto, publishMyOk]);

  const handleCreate = async () => {
    if (busy) return;
    setNotice(null);
    setBusy(true);
    try {
      await startCamera(facingModeRef.current);
    } catch (err) {
      setNotice(cameraErrorMessage(err, { galleryHint: false }));
      setBusy(false);
      return;
    }
    try {
      const made = await createRoom(roomFrame(FRAMES, null, 2).id);
      enterRoom({ ...made, isHost: true, room: null });
      sweepExpiredRooms().catch(() => {});
    } catch {
      stopCamera();
      setNotice('Ruangan gagal dibuat. Periksa koneksi internetmu, lalu coba lagi.');
    } finally {
      setBusy(false);
    }
  };

  const handleJoin = async (event) => {
    event.preventDefault();
    if (busy) return;
    const code = normalizeRoomCode(codeInput);
    if (!isRoomCode(code)) {
      setNotice('Kodenya 8 huruf dan angka, misalnya ABCD-2345. Cek lagi, ya.');
      return;
    }
    setNotice(null);
    setBusy(true);
    try {
      await startCamera(facingModeRef.current);
    } catch (err) {
      setNotice(cameraErrorMessage(err, { galleryHint: false }));
      setBusy(false);
      return;
    }
    try {
      const joined = await joinRoom(code);
      if (joined.error) {
        stopCamera();
        setNotice(JOIN_ERRORS[joined.error]);
        return;
      }
      enterRoom({ ...joined, isHost: joined.room.host === joined.uid });
    } catch {
      stopCamera();
      setNotice('Gagal masuk ruangan. Periksa koneksi internetmu, lalu coba lagi.');
    } finally {
      setBusy(false);
    }
  };

  const handleLeave = async () => {
    const s = sessionRef.current;
    if (!s) return;
    // Stop keeping the slot before freeing it, or it would be written straight back.
    stopsRef.current.forEach((stop) => stop());
    stopsRef.current = [];
    await (s.isHost ? endRoom(s.code) : leaveRoom(s.code, s.slot)).catch(() => {});
    finish(
      s.isHost ? 'Sesi selesai. Ruangan dan semua pesannya sudah dihapus.' : 'Kamu sudah keluar dari ruangan.',
      { forgetCode: s.isHost },
    );
  };

  // ── Host: frame and shutter ───────────────────────────────────────────────
  // The frame has to take as many photos as there are people; when the room
  // grows or shrinks past what it takes, the host switches to one that fits.
  // (On a result the frame belongs to that strip; "Foto lagi" fixes it then.)
  const memberCount = members.length;
  useEffect(() => {
    if (!session?.isHost || !room || stage !== 'lobby') return;
    const fitting = roomFrame(FRAMES, room.frame, Math.max(2, memberCount));
    if (fitting && fitting.id !== room.frame) setRoomFrame(session.code, fitting.id).catch(() => {});
  }, [session, room, memberCount, stage]);

  // Everyone's strip follows the host's frame, also after it is built.
  const roomFrameId = room?.frame;
  useEffect(() => {
    if (stage !== 'result' || !result || !roundOrder) return;
    const wanted = roomFrame(FRAMES, roomFrameId, roundOrder.length);
    if (wanted && wanted.id !== result.frameId) composeRound();
  }, [roomFrameId]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleChooseFrame = (id) => {
    const s = sessionRef.current;
    if (s?.isHost) setRoomFrame(s.code, id).catch(() => setNotice('Bingkai gagal diganti. Coba lagi.'));
  };

  const handleCallShot = async () => {
    const s = sessionRef.current;
    const list = roomMembers(roomRef.current?.slots);
    if (!s?.isHost || !meshReady(list)) return;
    const shotFrame = roomFrame(FRAMES, roomRef.current?.frame, list.length);
    if (!shotFrame) return;
    try {
      if (shotFrame.id !== roomRef.current?.frame) await setRoomFrame(s.code, shotFrame.id);
      const round = Math.max(handledRoundRef.current, roomRef.current?.shot?.round ?? 0) + 1;
      await callShot(s.code, {
        round,
        at: Math.round(Date.now() + offsetRef.current + SHOT_LEAD_MS),
        order: slotString(list.map((m) => m.slot)),
      });
    } catch {
      setNotice('Aba-aba foto gagal terkirim. Periksa koneksi internetmu, lalu coba lagi.');
    }
  };

  // ── Sharing ───────────────────────────────────────────────────────────────
  const copyText = async (text, what) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(what);
      setTimeout(() => setCopied(null), 2000);
    } catch {
      setNotice(`Salin manual, ya: ${text}`);
    }
  };

  const shareRoomLink = () => {
    const s = sessionRef.current;
    if (!s) return;
    const url = roomLink(s.code);
    if (typeof navigator.share === 'function') {
      navigator.share({ title: SHARE_TITLE, text: `Yuk Foto Bareng di Armeniaca! Kode ruangannya ${formatRoomCode(s.code)}.`, url }).catch(() => {});
    } else {
      copyText(url, 'link');
    }
  };

  const handleDownload = () => {
    if (!resultBlobRef.current) return;
    saveImage({
      blob: resultBlobRef.current,
      url: resultUrlRef.current,
      filename: `armeniaca-foto-bareng-${Date.now()}.jpg`,
      title: SHARE_TITLE,
      ios: isIos,
    });
  };

  const handleShare = () => {
    if (!resultBlobRef.current) return;
    shareImage({ blob: resultBlobRef.current, filename: 'armeniaca-foto-bareng.jpg', title: SHARE_TITLE, pageLink: pageUrl('/photostrip/bareng') });
  };

  const handleFilter = (key) => {
    filterRef.current = key;
    setFilter(key);
    composeRound(key);
  };

  const handleStartOver = () => {
    if (resultUrlRef.current) URL.revokeObjectURL(resultUrlRef.current);
    resultUrlRef.current = null;
    resultBlobRef.current = null;
    releaseRound();
    setResult(null);
    setRoundOrder(null);
    setEndedNote(null);
    setNotice(null);
    setStage('lobby');
    setPhase('start');
  };

  // ── What the room screen shows ────────────────────────────────────────────
  const position = new Map(members.map((m, i) => [m.slot, i + 1]));
  const nameOf = (slot) => `Orang ${position.get(slot) ?? slot + 1}`;
  const failed = members.filter((m) => m.slot !== session?.slot && peerStates[m.slot] === 'failed');
  const ready = meshReady(members);
  const othersUnlinked = missingLinks(members).filter(([a, b]) => a !== session?.slot && b !== session?.slot);
  const missingPhotos = (roundOrder ?? []).filter((slot) => !received.includes(slot));
  // On a result the host re-frames that strip; in the lobby, picks for who is here.
  const pickerCount = stage === 'result' && roundOrder ? roundOrder.length : Math.max(2, members.length);
  const eligibleFrames = framesFor(FRAMES, pickerCount);
  const waitingText = members.length < 2
    ? 'Bagikan kode ke teman. Begitu ada yang masuk, kalian bisa mulai.'
    : failed.length
      ? 'Belum bisa mulai: ada HP yang belum tersambung.'
      : othersUnlinked.length
        ? 'Menunggu HP teman-teman saling tersambung…'
        : 'Menyambungkan HP kalian…';

  const resultBlock = result && (
    <div className="flex flex-col items-center gap-4 w-full">
      <div className="relative w-full flex justify-center">
        <img
          src={result.url}
          alt="Strip Foto Bareng kalian"
          className="max-w-full rounded-xl shadow-lg"
          style={{ maxHeight: '70vh', opacity: composing ? 0.4 : 1, transition: 'opacity 0.2s' }}
        />
        {composing && (
          <div className="absolute inset-0 flex items-center justify-center" style={{ color: 'var(--retro-burgundy)' }}>
            <Spinner className="w-8 h-8" />
          </div>
        )}
      </div>
      <FrameCredit frame={FRAMES.find((f) => f.id === result.frameId) ?? frame} />
      <div className="flex flex-col items-center gap-2 w-full">
        <span className="text-xs" style={{ color: 'var(--retro-text-muted)' }}>Ganti filter (hanya di HP-mu)</span>
        <div className="flex gap-2 flex-wrap justify-center">
          {Object.entries(FILTERS).map(([key, { label }]) => (
            <Chip key={key} selected={filter === key} onClick={() => handleFilter(key)} disabled={composing || !roundRef.current}>
              {label}
            </Chip>
          ))}
        </div>
      </div>
      <p className="text-xs text-center" style={{ color: 'var(--retro-text-muted)' }}>
        {isIos ? 'Tekan Download lalu pilih "Simpan Gambar", atau tekan lama gambarnya' : 'Tekan Download untuk menyimpan ke perangkat'}
      </p>
      <div className="flex gap-2 w-full">
        <button
          type="button"
          onClick={handleDownload}
          disabled={composing}
          className="flex-1 min-h-11 rounded-full font-semibold text-sm transition hover:opacity-90 active:scale-95 disabled:opacity-40"
          style={{ backgroundColor: 'var(--retro-burgundy)', color: 'var(--retro-cream)' }}
        >
          Download
        </button>
        {canShare && <SecondaryButton onClick={handleShare} disabled={composing}>Bagikan</SecondaryButton>}
      </div>
    </div>
  );

  // ─────────────────────────────────────────────────────────────────────────
  return (
    <main className="min-h-screen flex flex-col items-center pt-28 pb-12 px-4" style={{ backgroundColor: 'var(--retro-bg-primary)' }}>
      <Seo {...META} />
      <canvas ref={canvasRef} className="hidden" />

      <div className="text-center mb-6">
        <h1 className="font-serif text-3xl mb-1" style={{ color: 'var(--retro-text-primary)' }}>Foto Bareng</h1>
        <p className="text-sm" style={{ color: 'var(--retro-text-secondary)' }}>
          Photobox online untuk 2–{MAX_MEMBERS} orang, dari HP masing-masing
        </p>
      </div>

      {notice && <p role="alert" className="text-sm text-red-700 text-center max-w-xs mb-5">{notice}</p>}

      {/* ── START ─────────────────────────────────────────────────────────── */}
      {phase === 'start' && (
        <div className="flex flex-col items-center gap-5 w-full max-w-sm">
          <ol className="w-full flex flex-col gap-2 text-sm leading-relaxed" style={{ color: 'var(--retro-text-secondary)' }}>
            <li><strong>1.</strong> Satu orang membuat ruangan, lalu membagikan kodenya.</li>
            <li><strong>2.</strong> Teman-teman masuk dengan kode itu, maksimal {MAX_MEMBERS} orang.</li>
            <li><strong>3.</strong> Hitung mundur bareng, tiap HP memotret pemiliknya, dan semua dapat strip yang sama.</li>
          </ol>

          {!isFirebaseConfigured || !WEBRTC_OK ? (
            <p role="alert" className="text-sm text-center" style={{ color: 'var(--retro-burgundy)' }}>
              {!WEBRTC_OK
                ? 'Browser ini belum mendukung Foto Bareng. Coba Chrome atau Safari versi terbaru.'
                : 'Foto Bareng belum bisa dipakai saat ini. Coba lagi nanti, ya.'}
            </p>
          ) : (
            <>
              <PrimaryButton onClick={handleCreate} disabled={busy}>
                {busy ? <><Spinner /> Menyiapkan…</> : 'Buat ruangan'}
              </PrimaryButton>

              <div className="flex items-center gap-3 w-full" aria-hidden="true">
                <span className="flex-1 h-px" style={{ backgroundColor: 'var(--retro-border)' }} />
                <span className="text-xs" style={{ color: 'var(--retro-text-muted)' }}>atau</span>
                <span className="flex-1 h-px" style={{ backgroundColor: 'var(--retro-border)' }} />
              </div>

              <form onSubmit={handleJoin} className="flex flex-col gap-2 w-full">
                <label htmlFor="kode-ruangan" className="text-xs" style={{ color: 'var(--retro-text-muted)' }}>
                  Punya kode dari teman?
                </label>
                <div className="flex gap-2">
                  <input
                    id="kode-ruangan"
                    value={codeInput}
                    onChange={(e) => setCodeInput(e.target.value.toUpperCase())}
                    placeholder="ABCD-2345"
                    autoComplete="off"
                    autoCapitalize="characters"
                    spellCheck={false}
                    maxLength={12}
                    className="flex-1 min-w-0 min-h-11 px-4 rounded-full border-2 text-base font-mono tracking-widest uppercase bg-transparent focus:outline-none"
                    style={{ borderColor: 'var(--retro-border)', color: 'var(--retro-text-primary)' }}
                  />
                  <button
                    type="submit"
                    disabled={busy}
                    className="min-h-11 px-5 rounded-full font-semibold text-sm border-2 transition active:scale-95 disabled:opacity-40"
                    style={{ borderColor: 'var(--retro-burgundy)', color: 'var(--retro-burgundy)' }}
                  >
                    Gabung
                  </button>
                </div>
              </form>
            </>
          )}

          <PrivacyNote />
          <p className="text-[11px] text-center" style={{ color: 'var(--retro-text-muted)' }}>
            Paling lancar kalau semua HP memakai Wi-Fi yang sama.
          </p>
          <Link to="/photostrip" className="min-h-11 inline-flex items-center text-xs underline px-2" style={{ color: 'var(--retro-text-secondary)' }}>
            Foto sendiri saja? Kembali ke Web Photobox
          </Link>
        </div>
      )}

      {/* ── ROOM ──────────────────────────────────────────────────────────── */}
      {phase === 'room' && session && (
        <div className="flex flex-col items-center gap-5 w-full max-w-sm">
          {/* The code, to read out or send */}
          <div className="w-full rounded-2xl p-4 flex flex-col items-center gap-2" style={{ backgroundColor: 'var(--retro-bg-secondary)' }}>
            <span className="text-xs" style={{ color: 'var(--retro-text-muted)' }}>Kode ruangan</span>
            <span className="font-mono text-3xl font-semibold tracking-[0.2em]" style={{ color: 'var(--retro-text-primary)' }}>
              {formatRoomCode(session.code)}
            </span>
            <div className="flex gap-2 w-full">
              <SecondaryButton onClick={() => copyText(session.code, 'code')}>{copied === 'code' ? 'Tersalin!' : 'Salin kode'}</SecondaryButton>
              <SecondaryButton onClick={shareRoomLink}>{copied === 'link' ? 'Link tersalin!' : 'Bagikan link'}</SecondaryButton>
            </div>
          </div>

          {/* Camera: the shape of a window in the frame, so the photo shows what you see */}
          <div
            className={`relative w-full bg-black rounded-xl overflow-hidden shadow-lg ${stage === 'result' ? 'hidden' : ''}`}
            style={{ aspectRatio: aspect }}
          >
            <video
              ref={videoRef}
              autoPlay playsInline muted
              className="w-full h-full object-cover"
              style={{ transform: facingMode === 'user' ? 'scaleX(-1)' : 'none' }}
            />
            <div role="status" className="absolute top-3 inset-x-0 flex justify-center px-3 pointer-events-none">
              {lowLight && (
                <span className="px-3 py-1.5 rounded-full text-xs font-medium bg-black/65 text-white text-center">
                  Cahaya kurang, coba hadap ke lampu
                </span>
              )}
            </div>
            {countdown !== null && (
              <div className="absolute inset-0 flex items-center justify-center bg-black/30" aria-live="assertive">
                {countdown === 'ready' ? (
                  <span className="text-white text-xl font-semibold" style={{ textShadow: '0 2px 12px #000c' }}>Siap-siap…</span>
                ) : (
                  <span className="text-white font-bold select-none text-[5rem] leading-none" style={{ textShadow: '0 2px 20px #000c' }}>
                    {countdown}
                  </span>
                )}
              </div>
            )}
            {flash && <div className="absolute inset-0 bg-white pointer-events-none" />}
            {(stage === 'lobby' || stage === 'result') && (
              <button
                type="button"
                onClick={handleFlip}
                className="absolute bottom-2 right-2 p-3 rounded-full bg-black/40 text-white hover:bg-black/60 transition active:scale-90"
                aria-label="Balik kamera"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M1 4v6h6"/><path d="M23 20v-6h-6"/>
                  <path d="M20.49 9A9 9 0 0 0 5.64 5.64L1 10m22 4l-4.64 4.36A9 9 0 0 1 3.51 15"/>
                </svg>
              </button>
            )}
          </div>

          {stage === 'collecting' && (
            <div className="w-full text-center flex flex-col items-center gap-1" style={{ color: 'var(--retro-text-secondary)' }}>
              <p className="text-sm flex items-center gap-2"><Spinner /> Mengumpulkan foto… {received.length}/{roundOrder?.length ?? 0}</p>
              {waitingLong && missingPhotos.length > 0 && (
                <p className="text-xs" style={{ color: 'var(--retro-text-muted)' }}>
                  Masih menunggu foto dari {joinNames(missingPhotos.map(nameOf))}. Kalau lama, mungkin sambungannya putus;
                  {session.isHost ? ' tekan Foto lagi.' : ' minta host menekan Foto lagi.'}
                </p>
              )}
            </div>
          )}

          {stage === 'result' && resultBlock}

          {roundNote && stage === 'lobby' && (
            <p className="text-sm text-center" style={{ color: 'var(--retro-text-secondary)' }}>{roundNote}</p>
          )}

          {/* Who is here, in strip order */}
          <div className="w-full flex flex-col gap-2">
            <span className="text-xs" style={{ color: 'var(--retro-text-muted)' }}>
              Di ruangan ({members.length}/{MAX_MEMBERS}) · urutan di strip sesuai urutan masuk
            </span>
            <ul className="flex flex-col gap-1.5">
              {members.map((m) => {
                const self = m.slot === session.slot;
                const label = PEER_LABELS[peerStates[m.slot] ?? 'connecting'];
                return (
                  <li key={m.slot} className="flex items-center justify-between gap-2 min-h-11 px-3 rounded-lg" style={{ backgroundColor: 'var(--retro-bg-secondary)' }}>
                    <span className="text-sm" style={{ color: 'var(--retro-text-primary)' }}>
                      {nameOf(m.slot)}
                      <span style={{ color: 'var(--retro-text-muted)' }}>
                        {m.slot === 0 ? ' · host' : ''}{self ? ' · kamu' : ''}
                      </span>
                    </span>
                    {!self && (
                      <span className="text-[11px] font-medium px-2 py-0.5 rounded-full" style={{ color: label.color, backgroundColor: label.bg }}>
                        {label.text}
                      </span>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>

          {failed.length > 0 && (
            <div role="alert" className="w-full rounded-xl p-3 flex flex-col gap-2" style={{ backgroundColor: '#FBE4E4', color: '#7C2D34' }}>
              <p className="text-sm leading-relaxed">
                Belum bisa tersambung dengan {joinNames(failed.map((m) => nameOf(m.slot)))}. Jaringan seluler sering
                menghalangi sambungan langsung antar-HP. Coba pindah ke Wi-Fi (paling bagus Wi-Fi yang sama), lalu tekan Coba lagi.
              </p>
              <button
                type="button"
                onClick={() => meshRef.current?.retryFailed()}
                className="self-start min-h-11 px-5 rounded-full text-sm font-semibold"
                style={{ backgroundColor: 'var(--retro-burgundy)', color: 'var(--retro-cream)' }}
              >
                Coba lagi
              </button>
            </div>
          )}

          {/* Frame: the host chooses, everyone's strip uses it */}
          {(stage === 'lobby' || stage === 'result') && (
            session.isHost ? (
              <div className="flex flex-col items-center gap-1 w-full">
                <FramePicker
                  frames={eligibleFrames}
                  selectedId={frame.id}
                  onSelect={handleChooseFrame}
                  label={`Bingkai untuk ${pickerCount} orang`}
                />
                <FrameCredit frame={frame} />
              </div>
            ) : (
              <p className="text-xs text-center" style={{ color: 'var(--retro-text-muted)' }}>
                Bingkai: <strong style={{ color: 'var(--retro-text-secondary)' }}>{frame.name}</strong> (dipilih host)
              </p>
            )
          )}

          {/* Controls */}
          {session.isHost ? (
            <div className="flex flex-col items-center gap-2 w-full">
              {(stage === 'lobby' || stage === 'result') && (
                <>
                  <PrimaryButton onClick={handleCallShot} disabled={!ready || composing}>
                    {stage === 'result' ? 'Foto lagi' : 'Mulai foto'}
                  </PrimaryButton>
                  {!ready && <p className="text-xs text-center" style={{ color: 'var(--retro-text-muted)' }}>{waitingText}</p>}
                </>
              )}
              {stage === 'collecting' && waitingLong && (
                <PrimaryButton onClick={handleCallShot} disabled={!ready}>Foto lagi</PrimaryButton>
              )}
              <button type="button" onClick={handleLeave} className="min-h-11 px-4 text-xs underline" style={{ color: 'var(--retro-text-muted)' }}>
                Akhiri sesi (ruangan dihapus)
              </button>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-2 w-full">
              {stage === 'lobby' && !roundNote && (
                <p className="text-xs text-center" style={{ color: 'var(--retro-text-muted)' }}>
                  {ready ? 'Semua sudah tersambung. Tunggu host menekan Mulai, lalu bersiap di depan kamera.' : waitingText}
                </p>
              )}
              <button type="button" onClick={handleLeave} className="min-h-11 px-4 text-xs underline" style={{ color: 'var(--retro-text-muted)' }}>
                Keluar dari ruangan
              </button>
            </div>
          )}

          <PrivacyNote />
        </div>
      )}

      {/* ── ENDED ─────────────────────────────────────────────────────────── */}
      {phase === 'ended' && (
        <div className="flex flex-col items-center gap-5 w-full max-w-sm">
          {endedNote && <p className="text-sm text-center" style={{ color: 'var(--retro-text-secondary)' }}>{endedNote}</p>}
          {resultBlock}
          <PrimaryButton onClick={handleStartOver}>Buat atau gabung ruangan lagi</PrimaryButton>
          <Link to="/photostrip" className="min-h-11 inline-flex items-center text-xs underline px-2" style={{ color: 'var(--retro-text-secondary)' }}>
            Ke Web Photobox
          </Link>
        </div>
      )}
    </main>
  );
}
