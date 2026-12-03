/**
 * The camera side of /photostrip and /photostrip/bareng: opening it, saying
 * plainly why it didn't open, the shutter click, and the low-light hint.
 * Browser only.
 */

import { useEffect, useState } from 'react';
import { LIGHT_START, meanLuma, nextLightState } from './photostripLight.js';

/** The camera stream, front ('user') or back ('environment'), without sound. */
export const openCamera = (facingMode) =>
  navigator.mediaDevices.getUserMedia({
    video: { facingMode, width: { ideal: 1280 }, height: { ideal: 720 } },
    audio: false,
  });

/**
 * What to tell someone when the camera didn't open, by the browser's error
 * name. `galleryHint`: the page has a gallery mode to suggest instead.
 */
export function cameraErrorMessage(err, { galleryHint = true } = {}) {
  switch (err?.name) {
    case 'NotAllowedError':
    case 'SecurityError':
      return 'Izin kamera ditolak. Izinkan kamera untuk situs ini di pengaturan browser, lalu coba lagi.';
    case 'NotFoundError':
    case 'OverconstrainedError':
      return galleryHint
        ? 'Kamera tidak ditemukan di perangkat ini. Kamu tetap bisa memakai mode Dari Galeri.'
        : 'Kamera tidak ditemukan di perangkat ini. Foto Bareng butuh kamera, coba pakai HP lain.';
    case 'NotReadableError':
    case 'AbortError':
      return 'Kamera sedang dipakai aplikasi lain. Tutup aplikasi itu, lalu coba lagi.';
    default:
      return 'Tidak bisa mengakses kamera. Pastikan izin kamera sudah diberikan di browser kamu.';
  }
}

/** A short shutter click from white noise (Web Audio, so no sound file to load). */
export function playShutter() {
  try {
    const ac = new (window.AudioContext || window.webkitAudioContext)();
    const len = Math.floor(ac.sampleRate * 0.06);
    const buf = ac.createBuffer(1, len, ac.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const src = ac.createBufferSource();
    const gain = ac.createGain();
    src.buffer = buf;
    gain.gain.setValueAtTime(0.22, ac.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + 0.06);
    src.connect(gain);
    gain.connect(ac.destination);
    src.start();
    src.stop(ac.currentTime + 0.06);
    src.addEventListener('ended', () => ac.close());
  } catch {
    /* no Web Audio: the flash still shows the photo was taken */
  }
}

const SAMPLE_MS = 400;
const SAMPLE_W = 32;
const SAMPLE_H = 24;

/**
 * True while the video in `videoRef` is too dark (see photostripLight.js).
 * Samples the middle of the picture, where a face usually is, so a dark room
 * behind a lit face doesn't count. Only runs while `active`.
 */
export function useLowLightHint(videoRef, active) {
  const [dark, setDark] = useState(false);
  useEffect(() => {
    setDark(false);
    if (!active) return undefined;
    const canvas = document.createElement('canvas');
    canvas.width = SAMPLE_W;
    canvas.height = SAMPLE_H;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    let state = LIGHT_START;
    const id = setInterval(() => {
      const video = videoRef.current;
      if (!ctx || !video || video.readyState < 2 || !video.videoWidth || document.hidden) return;
      const vw = video.videoWidth;
      const vh = video.videoHeight;
      try {
        ctx.drawImage(video, vw * 0.2, vh * 0.2, vw * 0.6, vh * 0.6, 0, 0, SAMPLE_W, SAMPLE_H);
        state = nextLightState(state, meanLuma(ctx.getImageData(0, 0, SAMPLE_W, SAMPLE_H).data));
        setDark(state.dark);
      } catch {
        /* a frame that can't be read yet */
      }
    }, SAMPLE_MS);
    return () => clearInterval(id);
  }, [active, videoRef]);
  return dark;
}

/** iPhone or iPad. iPadOS says it is a Mac, so a touch screen tells the two apart. */
export const isIosDevice = () =>
  /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
