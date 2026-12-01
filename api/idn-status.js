/**
 * /api/idn-status?username=jkt48_eli
 *
 * Proxies IDN App's public GraphQL endpoint (api.idn.app/graphql) to:
 *   1. Fetch the user's profile (avatar, bio, follower count)
 *   2. Fetch the current global live-streams list and detect whether
 *      that user is actively streaming right now
 *
 * GraphQL doesn't filter `getLivestreams` by streamerID reliably (the
 * arg is accepted but the upstream returns the same global list), so we
 * scan the array client-side and match by `creator.username`. The list
 * is paginated (~12 streams per page, ordered by viewer count desc), so
 * we walk pages until we find the user or hit an empty page.
 *
 * Edge-cached 20s + SWR 60s so all polling clients share a near-cached
 * read regardless of visitor count.
 *
 * Returned shape (only the fields we use):
 *   {
 *     isLive: boolean,
 *     profile: { username, name, avatar, bio, followerCount, shortId },
 *     liveStream: { slug, title, viewCount, liveAt, imageUrl, url } | null,
 *     fetchedAt: string
 *   }
 */

const GRAPHQL_URL = 'https://api.idn.app/graphql';
// Only the accounts the site shows. Any other username, or any extra query
// parameter, would be a fresh edge-cache key, so each request could set off up
// to nine upstream calls; with these, the edge cache answers almost all of them.
const USERNAMES = new Set(['jkt48_eli']);

const gql = async (query) => {
  const r = await fetch(GRAPHQL_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      'User-Agent':
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/121.0.0.0 Safari/537.36',
    },
    body: JSON.stringify({ query }),
  });
  if (!r.ok) throw new Error(`upstream ${r.status}`);
  return r.json();
};

export default async function handler(req, res) {
  const query = req.query || {};
  if (Object.keys(query).some((k) => k !== 'username')) {
    return res.status(400).json({ error: 'unknown query param' });
  }
  const username = typeof query.username === 'string' ? query.username.trim() : '';
  if (!username) {
    return res.status(400).json({ error: 'username query param required' });
  }
  // The allowlist also keeps the username safe to put in the GraphQL query.
  if (!USERNAMES.has(username)) {
    return res.status(400).json({ error: 'unknown username' });
  }

  const fetchStreamsPage = (page) =>
    gql(
      `{ getLivestreams(page: ${page}) {` +
        ' slug title status live_at view_count image_url' +
        ' playback_url room_identifier' +
        ' creator { username name }' +
        ' } }',
    );

  const MAX_PAGES = 8;

  try {
    const profilePromise = gql(
      `{ getPublicProfileByUsername(username: "${username}") {` +
        ' uuid username name avatar bio_description follower_count short_id' +
        ' } }',
    );

    let liveEntry = null;
    for (let page = 1; page <= MAX_PAGES; page += 1) {
      const resp = await fetchStreamsPage(page);
      const streams = resp?.data?.getLivestreams || [];
      if (streams.length === 0) break;
      const match = streams.find(
        (s) => s?.creator?.username === username && s?.status === 'live',
      );
      if (match) {
        liveEntry = match;
        break;
      }
    }

    const profileResp = await profilePromise;
    const profile = profileResp?.data?.getPublicProfileByUsername;

    res.setHeader('Cache-Control', 's-maxage=20, stale-while-revalidate=60');
    return res.status(200).json({
      isLive: !!liveEntry,
      profile: profile
        ? {
            username: profile.username,
            name: profile.name,
            avatar: profile.avatar,
            bio: profile.bio_description,
            followerCount: profile.follower_count,
            shortId: profile.short_id,
          }
        : null,
      liveStream: liveEntry
        ? {
            slug: liveEntry.slug,
            title: liveEntry.title,
            viewCount: liveEntry.view_count,
            liveAt: liveEntry.live_at,
            imageUrl: liveEntry.image_url,
            playbackUrl: liveEntry.playback_url,
            roomIdentifier: liveEntry.room_identifier,
            url: `https://www.idn.app/${encodeURIComponent(username)}/live/${liveEntry.slug}`,
          }
        : null,
      fetchedAt: new Date().toISOString(),
    });
  } catch (err) {
    console.error('[idn-status]', err);
    res.setHeader('Cache-Control', 's-maxage=10');
    return res.status(502).json({
      error: 'upstream error',
      isLive: false,
      profile: null,
      liveStream: null,
    });
  }
}
