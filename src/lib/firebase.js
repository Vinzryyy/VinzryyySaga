/**
 * Firebase init — Realtime Database (RTDB), plus anonymous Auth for writes.
 *
 * Why RTDB and not Firestore: as of mid-2024 Google requires billing on
 * all newly-created Firestore projects. RTDB still works on Spark/free
 * with no card. For the wishes wall (a flat list of submissions with
 * realtime read), RTDB is a fine fit and slightly simpler than Firestore.
 *
 * Env vars are loaded from `.env.local` (gitignored). See `.env.example`
 * for the full list.
 *
 * Every write needs a signed-in visitor (database.rules.json): a page signs
 * in anonymously the first time it writes (ensureSignedIn), so nobody sees a
 * login, and the rules can hold each visitor to their own limits (one heart
 * per wish, a few tree waterings a day, a wish a minute, their own presence).
 * Anonymous Auth must be on in the Firebase console
 * (Authentication → Sign-in method → Anonymous).
 */

import { initializeApp } from 'firebase/app';
import { browserLocalPersistence, indexedDBLocalPersistence, initializeAuth, signInAnonymously } from 'firebase/auth';
import { forceWebSockets, getDatabase, onValue, ref } from 'firebase/database';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID,
  databaseURL: import.meta.env.VITE_FIREBASE_DATABASE_URL,
};

export const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey && firebaseConfig.databaseURL,
);

// Init only when both required env vars are present. `getDatabase()`
// throws "FIREBASE FATAL ERROR: Cannot parse Firebase url" when
// databaseURL is missing — that crash propagates up through the lazy
// Countdown chunk and the ErrorBoundary catches it on Vercel deploys
// where the env vars haven't been set. Every consumer in lib/wishesDb
// already short-circuits via isFirebaseConfigured, so leaving these
// null is safe.
export const firebaseApp = isFirebaseConfigured
  ? initializeApp(firebaseConfig)
  : null;
// WebSocket only. The site's CSP (vercel.json) lets the database connect
// over wss://*.firebasedatabase.app but blocks the long-polling fallback,
// which loads scripts from the database host. Without this, a browser that
// remembers a failed WebSocket (from before the CSP allowed it) tries
// long-polling first and never connects.
if (firebaseApp) forceWebSockets();
export const realtimeDb = firebaseApp ? getDatabase(firebaseApp) : null;
// No popup/redirect resolver: anonymous sign-in is one request to
// identitytoolkit.googleapis.com, so no auth iframe or Google script loads.
export const firebaseAuth = firebaseApp
  ? initializeAuth(firebaseApp, { persistence: [indexedDBLocalPersistence, browserLocalPersistence] })
  : null;

let signingIn = null;
/** The visitor's uid, signing in anonymously first if needed (the same uid on later visits). */
export const ensureSignedIn = async () => {
  if (!firebaseAuth) throw new Error('Firebase belum terkonfigurasi.');
  await firebaseAuth.authStateReady();
  if (firebaseAuth.currentUser) return firebaseAuth.currentUser.uid;
  signingIn ??= signInAnonymously(firebaseAuth).finally(() => {
    signingIn = null;
  });
  return (await signingIn).user.uid;
};

/** The database server's clock (ms), from this browser's clock and the offset RTDB keeps (0 until it connects). */
export const serverNow = () =>
  new Promise((resolve) => {
    onValue(ref(realtimeDb, '.info/serverTimeOffset'), (snap) => resolve(Date.now() + (Number(snap.val()) || 0)), { onlyOnce: true });
  });

/** A message for a write the rules turned down; the fallback when signing in failed; else the error's own. */
export const writeError = (err, deniedMessage, fallback) => {
  if (/permission[_ ]denied/i.test(String(err?.code || err?.message || ''))) return deniedMessage;
  return String(err?.code || '').startsWith('auth/') ? fallback : err?.message || fallback;
};

if (!isFirebaseConfigured) {
  console.warn(
    '[firebase] Missing VITE_FIREBASE_* env vars — wishes feed disabled. Set VITE_FIREBASE_API_KEY and VITE_FIREBASE_DATABASE_URL (Vercel → Project → Settings → Environment Variables) to enable.',
  );
}
