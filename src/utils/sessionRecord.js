import { toLocalDayKey } from './dateKey';

/**
 * The session record.
 *
 * Every finished recitation is kept here with the tier it came from, the
 * ayahs, the pages it covered, the words that were wrong or unsure, and the
 * score. The sheikh report reads it, and the wird card uses it to know which
 * tier is already done today.
 *
 * It lives in the browser, per account, because the free backend has no
 * session endpoint yet. The shape is the one a server record would have, so
 * moving it later is a copy, not a rewrite.
 */

const PREFIX = 'thabat_sessions_v1';
const MAX_SESSIONS = 240;

export const sessionOwnerKey = (user) =>
  String(user?._id || user?.id || user?.email || 'local');

const storageKey = (owner) => `${PREFIX}:${owner}`;

const read = (owner) => {
  try {
    const raw = localStorage.getItem(storageKey(owner));
    const list = raw ? JSON.parse(raw) : [];
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
};

const write = (owner, list) => {
  try {
    localStorage.setItem(storageKey(owner), JSON.stringify(list.slice(0, MAX_SESSIONS)));
  } catch {
    // A full or blocked storage must never break a finished session.
  }
};

export const loadSessions = (owner) => read(owner);

export const saveSession = (owner, session = {}) => {
  const record = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    at: new Date().toISOString(),
    dayKey: toLocalDayKey(new Date()),
    tier: 'free',
    pages: [],
    missed: [],
    unsure: [],
    score: 0,
    ...session,
  };
  write(owner, [record, ...read(owner)]);
  return record;
};

export const sessionsForDay = (owner, dayKey = toLocalDayKey(new Date())) =>
  read(owner).filter((session) => session.dayKey === dayKey);

export const latestSession = (owner) => read(owner)[0] || null;

export const PASS_SCORE = 70;

/** Pages covered by a passing session today. */
export const pagesPassed = (sessions = []) => {
  const set = new Set();
  sessions.forEach((session) => {
    if ((Number(session.score) || 0) >= PASS_SCORE) {
      (session.pages || []).forEach((page) => set.add(Number(page)));
    }
  });
  return set;
};
