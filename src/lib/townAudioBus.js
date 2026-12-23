/**
 * townAudioBus — single source of truth untuk on/off + volume state
 * audio ArmeniacaTown.
 *
 * Tiga state:
 * - enabled (bool, persisted): user mau music play atau gak. Default
 *   true (auto-ON). User cuma matiin manual kalau geser slider ke 0
 *   atau klik mute.
 * - volume (0..1, persisted): gain target saat enabled. Default 0.25
 *   (gentle — ambient layer, bukan dominant). Slider UI di AmbientAudio.
 * - duckFactor (0..1, in-memory only): multiplier sementara buat ducking
 *   pas dialog/voice playing (Arme ngomong) — bukan user preference,
 *   jangan di-persist. Default 1.0 (no duck). Music components multiply
 *   final gain = volume * duckFactor.
 *
 * Kenapa butuh bus:
 * - AmbientAudio (per-halaman UI) dan TownMusic (global mount sekali di
 *   AppShell) hidup di komponen berbeda. Mereka sync via bus + localStorage.
 * - localStorage `storage` event cuma fire di TAB LAIN. Bus dispatch custom
 *   event buat sync same-tab.
 *
 * Storage keys legacy: `taman-audio-enabled` dipertahanin dari era
 * pre-rebrand /taman → /armeniacaTown supaya preference lama nggak reset.
 *
 * Volume key di-bump ke `-v2` saat default diturunin ke 0.25 — supaya
 * user yang udah set value lama (mis. 0.5) ikut reset ke ambient yg
 * lebih halus. Old key di-cleanup di readVolume biar localStorage rapih.
 */

const KEY_ENABLED = 'taman-audio-enabled';
const KEY_VOLUME = 'taman-audio-volume-v2';
const KEY_VOLUME_LEGACY = 'taman-audio-volume';
const EVENT = 'taman-audio-changed';

const DEFAULT_VOLUME = 0.25;

export const readEnabled = () => {
  try {
    const raw = localStorage.getItem(KEY_ENABLED);
    // Default true (auto-ON) — kalau user belum pernah set, anggap mau on.
    // Yang explicit set '0' aja yg di-treat off.
    return raw !== '0';
  } catch {
    return true;
  }
};

export const writeEnabled = (v) => {
  try {
    localStorage.setItem(KEY_ENABLED, v ? '1' : '0');
  } catch {
    /* storage blocked — no-op */
  }
  try {
    window.dispatchEvent(
      new CustomEvent(EVENT, { detail: { enabled: v, volume: readVolume() } })
    );
  } catch {
    /* SSR / window absent — no-op */
  }
};

export const readVolume = () => {
  try {
    // One-shot cleanup: legacy key (taman-audio-volume) di-remove kalau
    // ada. Value-nya gak di-migrate — tujuan bump key justru supaya old
    // value (mis. 50% atau 70%) di-reset ke default baru 25%.
    if (localStorage.getItem(KEY_VOLUME_LEGACY) !== null) {
      try {
        localStorage.removeItem(KEY_VOLUME_LEGACY);
      } catch {
        /* noop */
      }
    }
    const raw = localStorage.getItem(KEY_VOLUME);
    if (raw === null) return DEFAULT_VOLUME;
    const n = parseFloat(raw);
    if (Number.isNaN(n)) return DEFAULT_VOLUME;
    return Math.max(0, Math.min(1, n));
  } catch {
    return DEFAULT_VOLUME;
  }
};

export const writeVolume = (v) => {
  const clamped = Math.max(0, Math.min(1, v));
  try {
    localStorage.setItem(KEY_VOLUME, String(clamped));
  } catch {
    /* storage blocked — no-op */
  }
  try {
    window.dispatchEvent(
      new CustomEvent(EVENT, {
        detail: { enabled: readEnabled(), volume: clamped },
      })
    );
  } catch {
    /* SSR / window absent — no-op */
  }
};

export const subscribeEnabled = (cb) => {
  const onCustom = (e) => cb(!!e.detail?.enabled);
  const onStorage = (e) => {
    if (e.key === KEY_ENABLED) cb(e.newValue !== '0');
  };
  window.addEventListener(EVENT, onCustom);
  window.addEventListener('storage', onStorage);
  return () => {
    window.removeEventListener(EVENT, onCustom);
    window.removeEventListener('storage', onStorage);
  };
};

export const subscribeVolume = (cb) => {
  const onCustom = (e) => {
    const v = e.detail?.volume;
    if (typeof v === 'number') cb(v);
  };
  const onStorage = (e) => {
    if (e.key === KEY_VOLUME) {
      const n = parseFloat(e.newValue);
      if (!Number.isNaN(n)) cb(Math.max(0, Math.min(1, n)));
    }
  };
  window.addEventListener(EVENT, onCustom);
  window.addEventListener('storage', onStorage);
  return () => {
    window.removeEventListener(EVENT, onCustom);
    window.removeEventListener('storage', onStorage);
  };
};

// ── Duck channel (in-memory, non-persisted) ────────────────────────
// Dipakai buat ramping music turun pas Arme/dialog voice playing.
// Music components: final gain = volume * duckFactor.
let _duckFactor = 1.0;

export const readDuckFactor = () => _duckFactor;

export const writeDuckFactor = (v) => {
  const clamped = Math.max(0, Math.min(1, v));
  if (clamped === _duckFactor) return;
  _duckFactor = clamped;
  try {
    window.dispatchEvent(
      new CustomEvent(EVENT, {
        detail: {
          enabled: readEnabled(),
          volume: readVolume(),
          duckFactor: clamped,
        },
      }),
    );
  } catch {
    /* SSR / window absent — no-op */
  }
};

export const subscribeDuckFactor = (cb) => {
  const onCustom = (e) => {
    const v = e.detail?.duckFactor;
    if (typeof v === 'number') cb(v);
  };
  window.addEventListener(EVENT, onCustom);
  return () => window.removeEventListener(EVENT, onCustom);
};

// ── Faktor tempat (in-memory) ──────────────────────────────────────
// Musik kota mengecil di pantai dan dekat angklung, penuh di pusat kota
// (walk/SuaraTempat.jsx). Terpisah dari duck supaya tidak saling menimpa.
let _tempat = 1;
const tempatCb = new Set();
export const readTempat = () => _tempat;
export function writeTempat(v) {
  if (v === _tempat) return;
  _tempat = v;
  tempatCb.forEach((cb) => cb(v));
}
export function subscribeTempat(cb) {
  tempatCb.add(cb);
  return () => tempatCb.delete(cb);
}
