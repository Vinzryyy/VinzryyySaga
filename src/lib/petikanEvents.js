/**
 * Event cards for ArmePack (data/petikanEventCards.js): who owns which,
 * and the mission check. A card is granted on the first pluck inside its
 * window; outside the window it can't be won any more.
 *
 * Kept in this browser (key aprikot_event_cards, part of the ArmePack
 * backup): { [cardId]: { at: 'YYYY-MM-DD' } }
 */

import { EVENT_CARDS, EVENT_TEASE_DAYS } from '../data/petikanEventCards';

const KEY = 'aprikot_event_cards';
const DAY_MS = 86400000;

export const loadEventCards = () => {
  try {
    const v = JSON.parse(localStorage.getItem(KEY));
    if (!v || typeof v !== 'object') return {};
    const known = new Set(EVENT_CARDS.map((c) => c.id));
    return Object.fromEntries(Object.entries(v).filter(([id, x]) => known.has(id) && x && typeof x.at === 'string'));
  } catch {
    return {};
  }
};

const save = (owned) => {
  try {
    localStorage.setItem(KEY, JSON.stringify(owned));
  } catch {
    /* private mode: the card shows for this visit only */
  }
};

/** 'soon' | 'open' | 'over' for a card on a WIB day. */
export const eventPhase = (card, today) => (today < card.window.start ? 'soon' : today > card.window.end ? 'over' : 'open');

/** Days until the window opens (0 when open or over). */
export const daysUntil = (card, today) =>
  Math.max(0, Math.round((Date.parse(`${card.window.start}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`)) / DAY_MS));

/**
 * What the ArmePack page should mention today: open events not yet won,
 * and events opening within EVENT_TEASE_DAYS. → [{ card, phase, days }]
 */
export const eventNotices = (today, owned = loadEventCards()) =>
  EVENT_CARDS.map((card) => ({ card, phase: eventPhase(card, today), days: daysUntil(card, today) }))
    .filter(({ card, phase, days }) => !owned[card.id] && (phase === 'open' || (phase === 'soon' && days <= EVENT_TEASE_DAYS)));

/** The mission: a pluck inside an open window wins its card. → the cards just won. */
export const grantEventCardsOnPluck = (today) => {
  const owned = loadEventCards();
  const won = EVENT_CARDS.filter((c) => eventPhase(c, today) === 'open' && !owned[c.id]);
  if (!won.length) return [];
  for (const c of won) owned[c.id] = { at: today };
  save(owned);
  return won;
};
