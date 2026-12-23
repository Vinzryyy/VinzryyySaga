#!/usr/bin/env node
/**
 * Arsip tweet Eli (@H_EliJKT48). Hasil hanya lokal: reports/eli-tweets/ (tidak ikut git).
 *
 *   node scripts/eli-tweets.mjs pantau            tangkap tautan dari clipboard, gratis
 *   node scripts/eli-tweets.mjs tautan            proses links.txt, gratis
 *   node scripts/eli-tweets.mjs api               uji 10 tweet (perlu X_BEARER_TOKEN)
 *   node scripts/eli-tweets.mjs api --max-usd 20  ambil semua, berhenti di batas biaya
 *
 * "tautan" memakai oEmbed resmi X. "api" memakai full-archive search X API v2;
 * run berikutnya melanjutkan bagian yang belum terambil, lalu tweet baru.
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = process.env.ELI_TWEETS_DIR || path.join(ROOT, 'reports', 'eli-tweets');
const LINKS = path.join(OUT, 'links.txt');
const JSON_OUT = path.join(OUT, 'tweets.json');
const MD_OUT = path.join(OUT, 'tweets.md');
const STATE = path.join(OUT, 'state.json');
const USER = 'H_EliJKT48';
const START = '2018-09-01T00:00:00Z';
const USD_PER_POST = 0.005; // perkiraan; cocokkan dengan harga di akun developer X
const PILOT_POSTS = 10;
const LINK_RE = /https?:\/\/(?:www\.|mobile\.)?(?:x|twitter)\.com\/(\w+)\/status\/(\d+)/gi;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const readJson = (f, d) => (fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : d);
const write = (f, s) => {
  fs.mkdirSync(OUT, { recursive: true });
  fs.writeFileSync(`${f}.tmp`, s);
  fs.renameSync(`${f}.tmp`, f);
};
const idDate = (id) => new Date(Number((BigInt(id) >> 22n) + 1288834974657n)).toISOString();
const iso = (ms) => new Date(ms).toISOString().replace(/\.\d+Z$/, 'Z');
const wib = (d) => new Date(new Date(d).getTime() + 7 * 3600e3).toISOString().slice(0, 16).replace('T', ' ');
const decode = (s) =>
  s
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&mdash;/g, '—')
    .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&');

function parseLinks(text) {
  const mine = new Set();
  let others = 0;
  for (const m of text.matchAll(LINK_RE)) {
    if (m[1].toLowerCase() === USER.toLowerCase()) mine.add(m[2]);
    else others += 1;
  }
  return { ids: [...mine], others };
}

function save(incoming) {
  const map = new Map(readJson(JSON_OUT, []).map((t) => [t.id, t]));
  const before = map.size;
  for (const t of incoming) map.set(t.id, { ...map.get(t.id), ...t });
  // oEmbed kadang menghapus spasi di depan tautan dan tagar.
  for (const t of map.values()) {
    if (t.source === 'oembed') t.text = t.text.replace(/([^\s#])(?=https:\/\/t\.co\/|pic\.twitter\.com\/|#[A-Za-z])/g, '$1 ');
  }
  const all = [...map.values()].sort((a, b) => (BigInt(a.id) < BigInt(b.id) ? -1 : 1));
  write(JSON_OUT, `${JSON.stringify(all, null, 2)}\n`);
  let md = `# Arsip tweet Eli (@${USER})\n\n${all.length} tweet. Jam dalam WIB.\n`;
  let year = '';
  for (const t of all) {
    const when = wib(t.date);
    if (when.slice(0, 4) !== year) md += `\n## ${(year = when.slice(0, 4))}\n`;
    const counts = t.likes == null ? '' : ` · ${t.likes} suka · ${t.reposts} repost`;
    md += `\n**${when}** · [buka](${t.url})${t.type === 'tweet' || !t.type ? '' : ` · ${t.type}`}${counts}\n\n`;
    md += `${t.text.split('\n').map((l) => `> ${l}`).join('\n')}\n`;
  }
  write(MD_OUT, md);
  return { added: all.length - before, total: all.length };
}

async function watchClipboard() {
  fs.mkdirSync(OUT, { recursive: true });
  const seen = new Set(parseLinks(fs.existsSync(LINKS) ? fs.readFileSync(LINKS, 'utf8') : '').ids);
  console.log(`Siap. Salin tautan tweet @${USER} di browser. Ctrl+C kalau selesai.`);
  let stop = false;
  process.on('SIGINT', () => { stop = true; });
  let last = '';
  while (!stop) {
    let clip = '';
    try { clip = execFileSync('pbpaste', { encoding: 'utf8', maxBuffer: 5e7 }); } catch { /* bukan teks */ }
    if (clip !== last) {
      last = clip;
      for (const id of parseLinks(clip).ids) {
        if (seen.has(id)) { console.log(`  sudah ada  ${id}`); continue; }
        seen.add(id);
        fs.appendFileSync(LINKS, `https://x.com/${USER}/status/${id}\n`);
        console.log(`  ${seen.size}. ${wib(idDate(id))} WIB`);
      }
    }
    await sleep(400);
  }
  console.log('\nMengambil isi tweet…');
  await fetchLinks();
}

async function fetchLinks() {
  if (!fs.existsSync(LINKS)) throw new Error(`Belum ada ${LINKS}. Isi satu tautan per baris, atau pakai "pantau".`);
  const { ids, others } = parseLinks(fs.readFileSync(LINKS, 'utf8'));
  const have = new Set(readJson(JSON_OUT, []).map((t) => t.id));
  const todo = ids.filter((id) => !have.has(id));
  const got = [];
  const failed = [];
  for (const id of todo) {
    const q = new URLSearchParams({ url: `https://x.com/${USER}/status/${id}`, omit_script: '1', dnt: 'true' });
    try {
      const r = await fetch(`https://publish.x.com/oembed?${q}`, { signal: AbortSignal.timeout(20000) });
      if (r.status === 429) { failed.push(`${id}: X membatasi permintaan, ulangi nanti`); break; }
      if (!r.ok) throw new Error(r.status === 404 ? 'dihapus atau tidak publik' : `HTTP ${r.status}`);
      const e = await r.json();
      const author = (e.author_url || '').split('/').pop();
      if (author.toLowerCase() !== USER.toLowerCase()) throw new Error(`milik @${author}, dilewati`);
      const p = (e.html.match(/<p[^>]*>([\s\S]*?)<\/p>/) || [])[1] || '';
      const text = decode(p.replace(/<br\s*\/?>/gi, '\n').replace(/<[^>]+>/g, '')).trim();
      got.push({ id, url: `https://x.com/${USER}/status/${id}`, date: idDate(id), text, source: 'oembed' });
    } catch (err) { failed.push(`${id}: ${err.message}`); }
    await sleep(300);
  }
  const s = save(got);
  console.log(`${s.added} tweet baru, total ${s.total}. ${others ? `${others} tautan akun lain dilewati. ` : ''}Hasil: ${MD_OUT}`);
  if (failed.length) console.log(`Gagal ${failed.length}:\n  ${failed.join('\n  ')}`);
}

function token() {
  if (process.env.X_BEARER_TOKEN) return process.env.X_BEARER_TOKEN;
  for (const f of ['.env.local', '.env']) {
    const p = path.join(ROOT, f);
    const m = fs.existsSync(p) && fs.readFileSync(p, 'utf8').match(/^X_BEARER_TOKEN=(.+)$/m);
    if (m) return m[1].trim().replace(/^["']|["']$/g, '');
  }
  throw new Error('X_BEARER_TOKEN belum ada di .env.local.');
}

function fromApi(t, media) {
  const ref = (t.referenced_tweets || []).map((r) => r.type);
  return {
    id: t.id,
    url: `https://x.com/${USER}/status/${t.id}`,
    date: t.created_at,
    text: decode(t.note_tweet?.text || t.text || ''),
    type: ref.includes('replied_to') ? 'reply' : ref.includes('quoted') ? 'quote' : 'tweet',
    likes: t.public_metrics?.like_count,
    reposts: t.public_metrics?.retweet_count,
    media: (t.attachments?.media_keys || []).map((k) => media.get(k)).filter(Boolean)
      .map((m) => ({ type: m.type, url: m.url || m.preview_image_url })),
    source: 'api',
  };
}

async function fetchApi(args) {
  const i = args.indexOf('--max-usd');
  const usd = i >= 0 ? Number(args[i + 1]) : null;
  if (i >= 0 && !(usd > 0)) throw new Error('Tulis batas biaya, contoh: --max-usd 20');
  const cap = usd ? Math.floor(usd / USD_PER_POST) : PILOT_POSTS;
  if (cap < 10) throw new Error('Batas terlalu kecil; minimal 10 tweet ($0.05).');
  const auth = token();
  const query = `from:${USER} -is:retweet${args.includes('--tanpa-reply') ? ' -is:reply' : ''}`;
  const state = readJson(STATE, { query, ranges: [], newestChecked: START });
  if (state.query !== query) throw new Error(`Run sebelumnya memakai "${state.query}". Pakai opsi reply yang sama, atau pindahkan state.json.`);

  // Tiap range: tweet di antara start dan end yang belum terambil.
  const now = iso(Date.now() - 60e3);
  if (now > state.newestChecked) state.ranges.push({ start: state.newestChecked, end: now });
  state.newestChecked = now;

  let used = 0;
  let stopped = false;
  while (state.ranges.length && !stopped) {
    const range = state.ranges[state.ranges.length - 1];
    const end = range.end; // next_token hanya berlaku untuk query yang sama persis
    let next;
    do {
      if (cap - used < 10) { stopped = true; break; } // halaman terkecil di endpoint ini 10
      const q = new URLSearchParams({
        query, start_time: range.start, end_time: end, max_results: String(Math.min(100, cap - used)),
        'tweet.fields': 'created_at,public_metrics,referenced_tweets,attachments,note_tweet',
        expansions: 'attachments.media_keys', 'media.fields': 'type,url,preview_image_url',
      });
      if (next) q.set('next_token', next);
      const r = await fetch(`https://api.x.com/2/tweets/search/all?${q}`, {
        headers: { Authorization: `Bearer ${auth}` }, signal: AbortSignal.timeout(30000),
      });
      if (!r.ok) throw new Error(`X API ${r.status}: ${(await r.text()).slice(0, 400)}`);
      const body = await r.json();
      const rows = body.data || [];
      used += rows.length;
      const s = save(rows.map((t) => fromApi(t, new Map((body.includes?.media || []).map((m) => [m.media_key, m])))));
      next = body.meta?.next_token;
      if (rows.length) {
        const oldest = Math.min(...rows.map((t) => Date.parse(t.created_at)));
        range.end = iso(oldest + 1000);
      }
      if (!next) state.ranges.pop();
      write(STATE, JSON.stringify(state, null, 2));
      console.log(`${used} dibaca, sekitar $${(used * USD_PER_POST).toFixed(2)}, total arsip ${s.total}`);
      if (next) await sleep(1100);
    } while (next);
  }
  console.log(stopped ? 'Berhenti di batas. Jalankan lagi untuk melanjutkan.' : 'Selesai: semua yang tersedia sudah terambil.');
  console.log(`Hasil: ${MD_OUT}`);
}

const [mode, ...args] = process.argv.slice(2);
const modes = { pantau: watchClipboard, tautan: fetchLinks, api: () => fetchApi(args) };
if (!modes[mode]) {
  console.log('Pakai: node scripts/eli-tweets.mjs pantau | tautan | api [--max-usd 20] [--tanpa-reply]');
  process.exit(mode ? 1 : 0);
}
modes[mode]().catch((e) => { console.error(`Gagal: ${e.message}`); process.exit(1); });
