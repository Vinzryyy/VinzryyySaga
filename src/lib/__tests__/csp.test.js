import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { cwd } from 'node:process';
import { describe, expect, it } from 'vitest';
import { SKRIP_AWAL } from '../lemariAwal';

// The site's Content-Security-Policy (vercel.json) runs scripts from the
// site only, plus each inline script allowed by its hash, and lets no page
// be framed, except the pages the site shows in its own iframes. Breaking
// one of these rules only shows up as a browser console error in
// production. Until 30 Nov 2026 the preloader skip and the poster's embed
// mode were blocked that way, and the Peta Filosofi modal on /26 stayed
// empty because the poster it frames sent frame-ancestors 'none'.

const read = (path) => readFileSync(resolve(cwd(), path), 'utf8');
const filesUnder = (dir, ext) =>
  readdirSync(resolve(cwd(), dir), { recursive: true })
    .map(String)
    .filter((file) => file.endsWith(ext))
    .map((file) => `${dir}/${file}`);

/** Headers Vercel sends for a path: those of every rule whose source matches. */
const headersFor = (path) =>
  JSON.parse(read('vercel.json'))
    .headers.filter(({ source }) => new RegExp(`^${source}$`).test(path))
    .flatMap((rule) => rule.headers);

const policyFor = (path) => {
  const policies = headersFor(path).filter((h) => h.key === 'Content-Security-Policy');
  expect(policies, `${path} gets exactly one CSP`).toHaveLength(1);
  return Object.fromEntries(
    policies[0].value
      .split(';')
      .map((directive) => directive.trim().split(/\s+/))
      .filter(([name]) => name)
      .map(([name, ...sources]) => [name, sources]),
  );
};

/** Bodies of the scripts a page runs inline (not src=, not JSON data). */
const inlineScripts = (html) =>
  [...html.matchAll(/<script(\s[^>]*)?>([\s\S]*?)<\/script>/gi)]
    .filter(([, attrs = '']) => !/\ssrc\s*=/i.test(attrs) && !/type\s*=\s*["']?application\/(ld\+)?json/i.test(attrs))
    .map(([, , body]) => body);

const hashOf = (body) => `'sha256-${createHash('sha256').update(body, 'utf8').digest('base64')}'`;

// Each page file and a path it is served at (every app route is index.html).
const pages = [
  ['index.html', '/'],
  ['index.html', '/mini-games/irama'],
  ...filesUnder('public', '.html').map((file) => [file, file.slice('public'.length)]),
];

// Same-origin pages the app shows in an <iframe src="/…">.
const framed = [
  ...new Set(
    filesUnder('src', '.jsx').flatMap((file) =>
      [...read(file).matchAll(/<iframe\b[\s\S]{0,400}?\ssrc=["'{`]+(\/[^"'`?#}\s]+)/g)].map(([, path]) => path),
    ),
  ),
];

describe('Content-Security-Policy in vercel.json', () => {
  it('allows every inline script by its hash, in the policy its page gets', () => {
    for (const [file, path] of pages) {
      const scriptSrc = policyFor(path)['script-src'];
      for (const body of inlineScripts(read(file))) {
        expect(scriptSrc, `${file}: put ${hashOf(body)} in the script-src for ${path}`).toContain(hashOf(body));
      }
    }
  });

  it("allows the script the build adds to Lemari Eli's page (lib/lemariAwal.js)", () => {
    expect(policyFor('/mini-games/lemari')['script-src'], `put ${hashOf(SKRIP_AWAL)} in the script-src`).toContain(hashOf(SKRIP_AWAL));
  });

  it('lists no hash that no inline script has', () => {
    const used = new Set([...pages.flatMap(([file]) => inlineScripts(read(file)).map(hashOf)), hashOf(SKRIP_AWAL)]);
    const listed = JSON.parse(read('vercel.json'))
      .headers.flatMap((rule) => rule.headers)
      .filter((h) => h.key === 'Content-Security-Policy')
      .flatMap((h) => h.value.match(/'sha256-[^']+'/g) || []);
    expect(listed.filter((hash) => !used.has(hash))).toEqual([]);
  });

  it('lets the site frame its own embedded pages, and nothing frame the rest', () => {
    expect(framed).toContain('/filosofi-pohon-kebaikan.html');
    for (const path of framed) {
      expect(policyFor(path)['frame-ancestors'], path).toEqual(["'self'"]);
      expect(headersFor(path).find((h) => h.key === 'X-Frame-Options')?.value, path).toBe('SAMEORIGIN');
    }
    expect(policyFor('/')['frame-ancestors']).toEqual(["'none'"]);
    expect(headersFor('/').find((h) => h.key === 'X-Frame-Options')?.value).toBe('DENY');
  });

  it('has no 3D text that needs a blob worker and a font CDN', () => {
    // drei's <Text> (troika) needs both and this policy blocks both, without an
    // error to catch: the Aula in ArmeniacaTown then stayed on "Memuat aula...".
    const users = [...filesUnder('src', '.jsx'), ...filesUnder('src', '.js')].filter((file) =>
      /import\s*\{[^}]*\bText\b[^}]*\}\s*from\s*['"]@react-three\/drei['"]|from\s*['"]troika-three-text['"]/.test(read(file)),
    );
    expect(users, 'use components/taman/kit/TulisanDatar').toEqual([]);
  });

  it('lets the realtime database connect over WebSocket', () => {
    // firebase.js forces WebSocket: the long-polling fallback needs scripts from the database host.
    expect(policyFor('/')['connect-src']).toContain('wss://*.firebasedatabase.app');
    expect(read('src/lib/firebase.js')).toMatch(/forceWebSockets\(\)/);
  });

  it('lets the error reporter (public/kentongan.js) send what it finds', () => {
    // Blocked here it would stay silent, which looks the same as a site without errors.
    expect(read('public/kentongan.js')).toContain('https://firestore.googleapis.com');
    expect(policyFor('/')['connect-src']).toContain('https://firestore.googleapis.com');
    expect(read('index.html')).toContain('<script async src="/kentongan.js" data-situs="armeniaca"></script>');
  });
});
