# JKT48Connect schedule & M&G bot

Eli's theater shows and M&G / 2-Shot / Video Call sessions (with sold-out status) come from the JKT48Connect API (Free plan,
1,000 requests a month; see Quota) while jkt48.com blocks the old scraper.

- Script: `scripts/fetch-jkt48connect-schedule.mjs`
- Logic + tests: `src/lib/jkt48connect.js`, `src/lib/__tests__/jkt48connect.test.js`
- Output:
  - `public/data/eli-schedule.jkt48connect.json`: shows + exclusive sessions from the last 30 days and upcoming, plus older shows that `eli-show-log.json` doesn't have yet (the show counter adds them to its baseline)
  - `public/data/eli-sales.jkt48connect.json`: products on sale where Eli still has a session, per-session sold-out status (shown in "Sedang Dijual" on /schedule)
- Workflow: `.github/workflows/refresh-jkt48connect.yml`, every 6 hours, commits when something changes and otherwise once a day (~5 requests per run, ~620 a month)
- Merge order on the site (`src/lib/scheduleSource.js`): jkt48.com scrape > JKT48Connect > /admin/jadwal > manual JSON

Eli is matched by member key `helisma-putri` (id 112) in shows, and by
her full name "Helisma" in exclusive lanes. Never by "Eli": it is also
the start of "Elin".

## API key

Server-side only, never committed and never shipped to the browser. The
bot sends it as the `X-API-Key` header, not in the URL.

- Local: `JKT48CONNECT_API_KEY=…` in `.env.local` (gitignored). Run `node scripts/fetch-jkt48connect-schedule.mjs`.
  To try it without touching `public/data`, copy the two files to a folder and run with `JKT48CONNECT_OUT_DIR=<folder>`.
- GitHub: repository secret `JKT48CONNECT_API_KEY`. Without it the workflow does nothing.

## API address

`https://api.jkt48connect.app/api`. Until 22 Dec 2026 the bot used `api.jkt48connect.com`, which
answered every key, even a made-up one, with 503 "Validasi API key sementara tidak tersedia" from
about 10 Dec. To tell a bad address from a bad key, send a made-up `X-API-Key`: a working address
answers 401 "API key tidak valid".

## Quota

The key is on the Free plan: 1,000 requests a month, reset on the 1st at
00:00 WIB. Usage: https://api.jkt48connect.app/dashboard/usage. The
Fanbase application (50,000 a month, free) sent on 24 Nov 2026 was not
approved ("perbaiki data sesuai catatan lalu ajukan lagi"). Starter is
25,000 a month for Rp15.000 per 30 days.

A run reads only what can have changed:

- Shows: the newest page, back to two days before the last answer, so the first run after an
  outage also reads the shows it missed. Older shows come from the last file.
- Products: the list of the newest 15, then the detail of each product that is not closed. Once
  `sales_status` is `closed` the code goes into `closedProducts` in the schedule file and is not read
  again (sessions and lanes stay as they were; their events carry over from the last file).
- Budget: after the first response the bot reads `X-RateLimit-Remaining` and `X-RateLimit-Reset`
  and allows itself at most (remaining − 100) ÷ runs left until the reset (`requestBudget`, one run
  every `JKT48CONNECT_RUN_HOURS`). What it can't read waits for a later run; the last data carries
  over. A 429 (quota used up) leaves the files as they are.
- Each run logs `Requests this run: N. Quota: X of 1000 left`, and a warning under 20%.

Measured on 30 Nov 2026: the first run read everything (17 requests; 12 of the 15 products were
closed), the next run 5. Both gave the same events and sales as the old bot, which used ~18 a run.
GitHub ran the old hourly schedule only about 3 times a day (the twice-daily bot runs on time).

With the Fanbase or Starter plan the bot can run hourly again: cron `20 * * * *` and
`JKT48CONNECT_RUN_HOURS: '1'` in the workflow.

## When the API stops answering

`fetchedAt` in both files is the last time the API answered: the bot moves it when
something changes, and once a day (20 hours) when nothing does. An old `fetchedAt`
means the bot is not getting through, not that Eli has no new show.

- Under 48 hours: the run logs a warning and stays green. The site keeps the last data.
- From 48 hours: the run fails, with the API's own message in the log. GitHub mails
  the workflow's owner when Actions notifications are on.
- From 3 days without an answer from any bot: /schedule and the home page say the
  automatic update has stopped and point to jkt48.com (`botsStopped` in
  `src/lib/scheduleSource.js`).

Until it recovers, add shows at /admin/jadwal (`docs/admin-jadwal.md`). Once the bot
sees the same show, its copy wins, so nothing needs cleaning up.

This happened from 10 Dec 2026: every run got HTTP 503 "Validasi API key sementara
tidak tersedia", and nobody noticed because the bot always ended in success.

## Endpoints used

- `GET /api/theater?page&perpage`: shows with cast lists
- `GET /api/exclusives?page&perpage`: product list (newest first; the bot reads the newest 15)
- `GET /api/exclusives/:code`: sales periods, sessions, lanes with member name and `sold_out` / `available`

Sold-out status is as of the last run (shown as "Status per …"); the
card tells fans to double-check on jkt48.com before buying.
