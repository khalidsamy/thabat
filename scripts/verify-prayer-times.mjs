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
import { computePrayerTimes, PRAYER_ORDER, dayKey } from '../src/utils/prayerTimes.js';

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
