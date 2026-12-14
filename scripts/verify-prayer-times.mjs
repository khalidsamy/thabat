/**
 * Prayer times against a published reference.
 *
 * The numbers in test/fixtures/prayer-times-aladhan.json were fetched from the
 * Aladhan API (Egyptian General Authority method for the Egyptian cities, Umm
 * al-Qura for Riyadh, MWL for London) on 2026-12-14, for dates that cross
 * Egypt's DST change in both directions and include a summer day and the
 * Jan 1 relaunch date.
 *
 * What this check can prove: the astronomy, the longitude/zone conversion and
 * the DST handling all agree with a published timetable to the minute.
 * What it cannot prove: anything about notification delivery on a phone.
 *
 * Run: node scripts/verify-prayer-times.mjs
 */
import { readFileSync } from 'node:fs';
import { computePrayerTimes, PRAYER_ORDER, dayKey, civilDateAt } from '../src/utils/prayerTimes.js';

const fixture = JSON.parse(readFileSync('test/fixtures/prayer-times-aladhan.json', 'utf8'));
const KEYS = { Fajr: 'fajr', Sunrise: 'sunrise', Dhuhr: 'dhuhr', Asr: 'asr', Maghrib: 'maghrib', Isha: 'isha' };

const toMinutes = (hhmm) => {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
};

// Egypt and Riyadh are the places this app is for: there a wrong minute is a
// bug. London is carried only to show where the method stops being right (high
// latitude, where a Fajr angle may never be reached); it is reported, not
// failed, until a high-latitude rule exists.
const STRICT = new Set(['cairo', 'alexandria', 'aswan', 'riyadh']);
// Asr is the one time where two published tables can differ by a couple of
// minutes: it depends on how each one evaluates the sun's declination at the
// hour Asr falls, and around the equinox that moves fastest. Two minutes is the
// tolerance for Asr; every other time is held to one.
const TOLERANCE = { asr: 2, default: 1 };

let worst = 0;
let failures = 0;
let skipped = 0;
let informational = 0;

for (const c of fixture.cases) {
  const [dd, mm, yyyy] = c.date.split('-').map(Number);
  const date = { year: yyyy, month: mm, day: dd };
  const times = computePrayerTimes({
    date,
    latitude: c.latitude,
    longitude: c.longitude,
    timeZone: c.timeZone,
    method: { 5: 'EGYPTIAN', 4: 'UMM_AL_QURA', 3: 'MWL' }[c.method] || 'EGYPTIAN',
  });
  const diffs = [];
  for (const [label, key] of Object.entries(KEYS)) {
    const expected = c.timings[label];
    if (!times[key]) {
      skipped += 1;
      diffs.push(`${key}=none(ref ${expected})`);
      continue;
    }
    const diff = toMinutes(times[key].clock) - toMinutes(expected);
    const limit = TOLERANCE[key] ?? TOLERANCE.default;
    if (STRICT.has(c.city)) {
      worst = Math.max(worst, Math.abs(diff));
      if (Math.abs(diff) > limit) failures += 1;
    } else if (Math.abs(diff) > limit) {
      informational += 1;
    }
    diffs.push(`${key}=${times[key].clock}${diff === 0 ? '' : `(${diff > 0 ? '+' : ''}${diff})`}`);
  }
  console.log(`${c.city.padEnd(10)} ${dayKey(date)}  ${diffs.join('  ')}`);
}

console.log(
  `\nEgypt and Riyadh: worst difference ${worst} min, cells over 1 minute ${failures}. ` +
    `Outside the strict set: ${informational} cell(s) over 1 minute, ${skipped} time(s) the sun never reaches.`,
);
if (failures > 0) {
  console.error('FAILED: a prayer time is more than one minute away from the reference.');
  process.exit(1);
}
console.log('OK: every computed time is within tolerance of the published reference (1 minute, 2 for Asr).');

// ---------------------------------------------------------------------------
// Every day of the year, not just the days a table lists.
//
// Comparing HH:MM strings cannot catch an instant that is a whole day early:
// the clock reads correctly and the date is wrong. This sweep asserts the two
// things a reminder depends on, day by day: each time belongs to the date it was
// computed for, and the day's times are in order. The March window is the one
// that broke once: the sun's longitude wraps a day before the mean longitude
// does, and without normalising the equation of time noon moves back 24 hours.
// ---------------------------------------------------------------------------

const sweepPlaces = [
  { city: 'cairo', latitude: 30.0444, longitude: 31.2357, timeZone: 'Africa/Cairo' },
  { city: 'london', latitude: 51.5074, longitude: -0.1278, timeZone: 'Europe/London' },
  { city: 'sydney', latitude: -33.8688, longitude: 151.2093, timeZone: 'Australia/Sydney' },
  { city: 'new-york', latitude: 40.7128, longitude: -74.006, timeZone: 'America/New_York' },
  { city: 'jakarta', latitude: -6.2088, longitude: 106.8456, timeZone: 'Asia/Jakarta' },
  { city: 'makkah', latitude: 21.3891, longitude: 39.8579, timeZone: 'Asia/Riyadh' },
];

const order = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'];
let wrongDay = 0;
let outOfOrder = 0;
let afterMidnight = 0;
let days = 0;

for (const place of sweepPlaces) {
  const start = Date.UTC(2026, 0, 1);
  for (let offset = 0; offset < 730; offset += 1) {
    const cursor = new Date(start + offset * 86400000);
    const date = {
      year: cursor.getUTCFullYear(),
      month: cursor.getUTCMonth() + 1,
      day: cursor.getUTCDate(),
    };
    const expected = dayKey(date);
    const expectedMs = Date.UTC(date.year, date.month - 1, date.day);
    const times = computePrayerTimes({ ...place, date, method: 'EGYPTIAN' });
    days += 1;
    let previous = -Infinity;
    for (const key of order) {
      const entry = times[key];
      if (!entry) continue;
      // A time is wrong when it lands on an earlier date, or more than a day
      // later. Landing on the next date is legitimate: at high latitude in
      // summer, Isha falls after midnight and belongs to that prayer's night.
      const dayShift = Math.round((entry.instant.getTime() - expectedMs) / 86400000);
      if (dayShift < 0 || dayShift > 1) {
        if (wrongDay < 6) console.error(`  wrong day: ${place.city} ${expected} ${key} -> ${entry.instant.toISOString()}`);
        wrongDay += 1;
      } else if (dayShift === 1) {
        afterMidnight += 1;
      }
      if (entry.instant.getTime() <= previous) {
        if (outOfOrder < 6) console.error(`  out of order: ${place.city} ${expected} ${key}`);
        outOfOrder += 1;
      }
      previous = entry.instant.getTime();
    }
  }
}

console.log(
  `\nDay sweep: ${days} place-days over two years, ${wrongDay} time(s) on the wrong date, ` +
    `${outOfOrder} out of order, ${afterMidnight} time(s) legitimately after midnight.`,
);
if (wrongDay || outOfOrder) {
  console.error('FAILED: a computed time does not belong to the date it was computed for.');
  process.exit(1);
}
console.log('OK: every computed time falls on its own date, in order, all year round.');
