import { pagesPassed } from './sessionRecord';

/**
 * ورد اليوم: سبق، سبقي، منزل.
 *
 * One scheduler, three views of it, as the hifz method actually works:
 *   سبق  - today's new lesson, capped at a page and stopped when the backlog
 *          of revision is more than twice the daily capacity.
 *   سبقي - whatever the consolidation ladder says is due (rungs 1, 2, 4, 7).
 *   منزل - the older memorised portion, rotating, sized by how much is
 *          memorised: nothing under one juz, a page or two up to five juz,
 *          then memorised / cycle pages a day.
 *
 * A tier counts as done when today's passing sessions covered its pages, no
 * matter which screen the session was started from.
 */

const PASS = 70;

const dayOfYear = (date = new Date()) => {
  const start = new Date(date.getFullYear(), 0, 0);
  return Math.floor((date - start) / 86400000);
};

export const formatPageRuns = (pages = []) => {
  const sorted = [...new Set(pages.map(Number).filter((p) => Number.isInteger(p) && p > 0))]
    .sort((a, b) => a - b);
  if (!sorted.length) return '';
  const runs = [];
  let start = sorted[0];
  let previous = sorted[0];
  sorted.slice(1).forEach((page) => {
    if (page === previous + 1) {
      previous = page;
      return;
    }
    runs.push([start, previous]);
    start = page;
    previous = page;
  });
  runs.push([start, previous]);
  return runs.map(([a, b]) => (a === b ? `${a}` : `${a}–${b}`)).join('، ');
};

export const buildWird = ({ progress, dueItems = [], sessions = [], today = new Date() } = {}) => {
  const memorised = Math.max(0, Number(progress?.totalMemorized) || 0);
  const currentPage = Math.max(1, Number(progress?.currentPage) || 1);
  const daily = Math.max(1, Number(progress?.dailyTarget) || 1);
  const covered = pagesPassed(sessions);

  const duePages = [...new Set((dueItems || [])
    .map((item) => Number(item?.page))
    .filter((page) => Number.isInteger(page) && page > 0))].sort((a, b) => a - b);

  // سبقي: the ladder's due pages, bounded so one busy day cannot swallow the evening.
  const sabqiLimit = Math.max(daily, 4);
  const sabqi = duePages.slice(0, sabqiLimit);
  const tiers = [{
    key: 'sabqi',
    pages: sabqi,
    waiting: Math.max(0, duePages.length - sabqi.length),
    done: sabqi.length > 0 && sabqi.every((page) => covered.has(page)),
  }];

  // منزل: everything the ladder has finished with, oldest first by rotation.
  if (memorised >= 20) {
    const cycle = Math.max(1, Math.min(30, Math.floor(memorised / 5)));
    const perDay = Math.max(1, Math.round(memorised / cycle));
    const recentFrom = Math.max(1, currentPage - Math.max(daily, 2));
    const pool = [];
    for (let page = 1; page < recentFrom; page += 1) {
      if (!sabqi.includes(page)) pool.push(page);
    }
    const manzil = [];
    if (pool.length) {
      const offset = (dayOfYear(today) * perDay) % pool.length;
      for (let i = 0; i < Math.min(perDay, pool.length); i += 1) {
        manzil.push(pool[(offset + i) % pool.length]);
      }
    }
    tiers.push({
      key: 'manzil',
      pages: manzil.sort((a, b) => a - b),
      cycle,
      done: manzil.length > 0 && manzil.every((page) => covered.has(page)),
    });
  }

  // سبق: the new lesson, one page at most, and it steps aside for the backlog.
  const backlog = duePages.length;
  const gated = backlog > daily * 2;
  const sabaq = gated ? [] : [currentPage];
  tiers.unshift({
    key: 'sabaq',
    pages: sabaq,
    gated,
    done: sabaq.length > 0 && sabaq.every((page) => covered.has(page)),
  });

  return { tiers, backlog, daily, memorised, currentPage };
};

export const isPassingSession = (session) => (Number(session?.score) || 0) >= PASS;
