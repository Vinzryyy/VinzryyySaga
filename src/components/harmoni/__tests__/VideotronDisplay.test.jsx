import React from 'react';
import { act, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import VideotronDisplay from '../VideotronDisplay';

// The two clips weigh ~9 MB, so the page must not fetch them until a screen
// comes near the viewport, and must still play them once it is in view.

let observers;
let play;
let load;
beforeEach(() => {
  observers = [];
  vi.stubGlobal('IntersectionObserver', class {
    constructor(callback, options) {
      this.callback = callback;
      this.options = options;
      observers.push(this);
    }
    observe() {}
    disconnect() {}
  });
  play = vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue(undefined);
  load = vi.spyOn(HTMLMediaElement.prototype, 'load').mockImplementation(() => {});
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  vi.useRealTimers();
});

const videos = (container) => [...container.querySelectorAll('video')];
const fire = (predicate) => act(() => {
  observers.filter((o) => predicate(o.options)).forEach((o) => o.callback([{ isIntersecting: true }]));
});

describe('VideotronDisplay', () => {
  it('fetches nothing on mount', () => {
    const { container } = render(<VideotronDisplay />);
    expect(videos(container)).toHaveLength(2);
    for (const video of videos(container)) expect(video.getAttribute('preload')).toBe('none');
    expect(load).not.toHaveBeenCalled();
    expect(play).not.toHaveBeenCalled();
  });

  it('starts buffering when a screen nears the viewport and plays it once in view', () => {
    const { container } = render(<VideotronDisplay />);
    fire((options) => options.rootMargin);
    expect(load).toHaveBeenCalledTimes(2);
    for (const video of videos(container)) expect(video.preload).toBe('auto');
    expect(play).not.toHaveBeenCalled();

    fire((options) => options.threshold);
    expect(play).toHaveBeenCalledTimes(2);
    expect(load).toHaveBeenCalledTimes(2); // no reload, which would cut playback
  });

  it('autoplays after mount where IntersectionObserver is missing', () => {
    vi.useFakeTimers();
    vi.stubGlobal('IntersectionObserver', undefined);
    render(<VideotronDisplay />);
    expect(play).not.toHaveBeenCalled();
    act(() => vi.advanceTimersByTime(300));
    expect(play).toHaveBeenCalledTimes(2);
  });
});
