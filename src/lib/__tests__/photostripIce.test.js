import { describe, expect, it } from 'vitest';
import { PUBLIC_STUN, getIceServers } from '../photostripIce';

describe('getIceServers', () => {
  it('gives public STUN only for now: no relay, so no credentials in the browser', async () => {
    const servers = await getIceServers();
    expect(servers).toBe(PUBLIC_STUN);
    const urls = servers.flatMap((s) => [s.urls].flat());
    expect(urls.length).toBeGreaterThan(0);
    for (const url of urls) expect(url).toMatch(/^stun:[a-z0-9.-]+:\d+$/);
    expect(servers.some((s) => s.username || s.credential)).toBe(false);
  });
});
