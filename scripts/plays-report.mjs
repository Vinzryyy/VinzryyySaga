/**
 * Daily players per game, from RTDB plays/{game}/{YYYY-MM-DD} (src/lib/playCounter.js).
 * Each number is how many visitors played that game that WIB day, each counted once.
 *
 *   FIREBASE_DATABASE_URL=https://<project>-default-rtdb.<region>.firebasedatabase.app \
 *     node scripts/plays-report.mjs [days, default 14]
 *
 * plays is public read, so no key is needed.
 */
import process from 'node:process';
import { PLAY_GAMES } from '../src/lib/playGames.js';

const base = (process.env.FIREBASE_DATABASE_URL || process.env.VITE_FIREBASE_DATABASE_URL || '').replace(/\/+$/, '');
if (!/^https:\/\/[\w.-]+\.(firebasedatabase\.app|firebaseio\.com)$/.test(base)) {
  console.error('Set FIREBASE_DATABASE_URL to the Realtime Database URL (Firebase console → Realtime Database → Data).');
  process.exit(1);
}
const days = Math.max(1, Math.min(90, Number(process.argv[2]) || 14));

const res = await fetch(`${base}/plays.json`);
if (!res.ok) {
  console.error(`The database answered ${res.status}.`);
  process.exit(1);
}
const plays = (await res.json()) || {};

const DAY_MS = 86_400_000;
const dayKeyWIB = (ms) => new Date(ms + 7 * 3_600_000).toISOString().slice(0, 10);
const keys = Array.from({ length: days }, (_, i) => dayKeyWIB(Date.now() - (days - 1 - i) * DAY_MS));

const rows = PLAY_GAMES.map((game) => {
  const counts = keys.map((k) => Number(plays[game]?.[k]) || 0);
  return { game, counts, total: counts.reduce((a, b) => a + b, 0) };
}).sort((a, b) => b.total - a.total);

const col = (s, n) => String(s).padStart(n);
console.log(`Pemain per game per hari (WIB), ${keys[0]} sampai ${keys.at(-1)}\n`);
console.log(col('game', 9) + keys.map((k) => col(k.slice(5), 6)).join('') + col('total', 7) + col('rata2', 7));
for (const r of rows) {
  console.log(col(r.game, 9) + r.counts.map((c) => col(c, 6)).join('') + col(r.total, 7) + col((r.total / days).toFixed(1), 7));
}
