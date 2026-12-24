import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SITE_CONFIG } from '../../config/siteConfig';
import { WELCOME_KEY, rememberWelcome, shouldWelcome } from '../wrappedInvite';

const end = Date.parse(SITE_CONFIG.home.hero.wrapped.availableUntilIso);
const { showModal } = HTMLDialogElement.prototype;

describe('the welcome to Eli 2026 Wrapped', () => {
  beforeEach(() => {
    localStorage.clear();
    window.history.replaceState(null, '', '/');
    HTMLDialogElement.prototype.showModal = () => {};
  });
  afterEach(() => {
    vi.restoreAllMocks();
    if (showModal) HTMLDialogElement.prototype.showModal = showModal;
    else delete HTMLDialogElement.prototype.showModal;
  });

  it('opens until the invitation ends', () => {
    expect(shouldWelcome(end - 1)).toBe(true);
    expect(shouldWelcome(end)).toBe(false);
  });

  it('opens once per browser', () => {
    rememberWelcome();
    expect(localStorage.getItem(WELCOME_KEY)).toBe('dismissed');
    expect(shouldWelcome(end - 1)).toBe(false);
  });

  it('stays away from a link to a part of the page', () => {
    window.history.replaceState(null, '', '/#schedule');
    expect(shouldWelcome(end - 1)).toBe(false);
  });

  it('stays away when the browser cannot remember the answer or show a dialog', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => { throw new DOMException('closed', 'SecurityError'); });
    expect(shouldWelcome(end - 1)).toBe(false);
    vi.restoreAllMocks();
    delete HTMLDialogElement.prototype.showModal;
    expect(shouldWelcome(end - 1)).toBe(false);
  });
});
