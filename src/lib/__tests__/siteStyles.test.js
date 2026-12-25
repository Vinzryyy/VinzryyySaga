import { afterEach, describe, expect, it, vi } from 'vitest';
import { applySiteStyles } from '../siteStyles';

const addLink = (sheet) => {
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.media = 'print';
  Object.defineProperty(link, 'sheet', { value: sheet });
  document.head.append(link);
  return link;
};
const settled = async (promise) => {
  const done = vi.fn();
  promise.then(done);
  await Promise.resolve();
  await Promise.resolve();
  await Promise.resolve();
  return done;
};

describe('applySiteStyles', () => {
  afterEach(() => {
    document.head.replaceChildren();
  });

  it('is done at once without such a stylesheet, as on the dev server', async () => {
    expect(await settled(applySiteStyles())).toHaveBeenCalled();
  });

  it('turns on a stylesheet that has already loaded', async () => {
    const link = addLink({});
    expect(await settled(applySiteStyles())).toHaveBeenCalled();
    expect(link.media).toBe('all');
  });

  it.each(['load', 'error'])('waits for one that is still loading, until its %s', async (event) => {
    const link = addLink(null);
    const styles = applySiteStyles();
    expect(await settled(styles)).not.toHaveBeenCalled();
    link.dispatchEvent(new Event(event));
    expect(await settled(styles)).toHaveBeenCalled();
    expect(link.media).toBe('all');
  });
});
