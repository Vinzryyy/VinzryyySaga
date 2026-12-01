import { describe, expect, it } from 'vitest';
import { describeRoute, drainSSE } from '../../../api/arme-chat.js';

describe('drainSSE', () => {
  it('parses LF-separated events', () => {
    const { events, rest } = drainSSE('data: {"a":1}\n\ndata: {"b":2}\n\npartial');
    expect(events).toEqual(['{"a":1}', '{"b":2}']);
    expect(rest).toBe('partial');
  });
  it('parses CRLF-separated events (Gemini alt=sse)', () => {
    const { events } = drainSSE('data: {"candidates":[]}\r\n\r\ndata: {"x":1}\r\n\r\n');
    expect(events).toEqual(['{"candidates":[]}', '{"x":1}']);
  });
});

describe('describeRoute', () => {
  it('describes the site routes', () => {
    expect(describeRoute('/gallery/2025')).toContain('"2025"');
    expect(describeRoute('/armeniacaTown/r3')).toContain('R3');
    expect(describeRoute('/armeniacaTown/r3/kolam')).toContain('R3');
  });

  it('keeps a made-up pathname out of the prompt', () => {
    expect(describeRoute(`/gallery/${'a'.repeat(1_000_000)}`)).toBeNull();
    expect(describeRoute('/gallery/2025<script>')).toBeNull();
    expect(describeRoute('/armeniacaTown/r9')).toBeNull();
    expect(describeRoute('constructor')).toBeNull();
    expect(describeRoute('__proto__')).toBeNull();
    expect(describeRoute(['/gallery/2025'])).toBeNull();
  });
});
