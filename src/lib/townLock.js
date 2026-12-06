/**
 * Mode kunci ArmeniacaTown (HP, iPad, PC): layar penuh (+ landscape di layar sentuh), tanpa navbar
 * situs, keluar hanya lewat tombol jeda (lihat
 * components/taman/MobileTownLock.jsx). Di sini cuma status bersama dan
 * deteksi perangkat, supaya Navbar, MotionToggle dan RotateRecommendation
 * bisa menyingkir saat mode ini aktif.
 */
import { useSyncExternalStore } from 'react';

let active = false;
const listeners = new Set();

export const isTownLockActive = () => active;

export const setTownLockActive = (v) => {
  if (v === active) return;
  active = v;
  if (typeof document !== 'undefined') {
    if (v) document.documentElement.dataset.townLock = 'on';
    else delete document.documentElement.dataset.townLock;
  }
  listeners.forEach((cb) => cb());
};

const subscribe = (cb) => {
  listeners.add(cb);
  return () => listeners.delete(cb);
};

export const useTownLockActive = () => useSyncExternalStore(subscribe, isTownLockActive, () => false);

/**
 * Mode kunci berlaku di semua perangkat (HP, iPad/tablet, PC).
 * Fungsi ini satu-satunya tempat untuk mengecualikan perangkat.
 */
export const isTownLockDevice = () => {
  if (typeof window === 'undefined') return false;
  // Dev: ?lock=0 mematikan mode kunci (tangkapan layar otomatis, debug).
  if (import.meta.env.DEV && new URLSearchParams(window.location.search).get('lock') === '0') return false;
  return true;
};

/**
 * Perangkat sentuh (HP, iPad, tablet; termasuk iPad dengan trackpad):
 * di sini kota wajib landscape. PC tidak diminta memutar layar.
 */
export const isTouchDevice = () => {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  const coarse = window.matchMedia('(any-pointer: coarse)').matches;
  const ipadOS = navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1;
  return coarse || ipadOS;
};

/** Rute kota: gerbang, peta dan semua petak. */
export const isTownPath = (pathname) => pathname === '/armeniacaTown' || pathname.startsWith('/armeniacaTown/');
