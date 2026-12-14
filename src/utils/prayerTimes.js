/**
 * Prayer times, computed on the device.
 *
 * Why this is not an API call: a reminder that depends on a network request is
 * a reminder that fails on a train, on a weak signal, or when a free service
 * rate-limits us. Prayer times are deterministic astronomy, so they are computed
 * here, offline, and the coordinates never leave the phone.
 *
 * Two things this file is careful about, because both silently break reminders:
 *
 *  1. The instant. Every prayer time is returned as an absolute Date, built from
 *     UTC midnight plus the solar hour minus longitude/15. That number is the
 *     same wherever the phone thinks it is, so a phone left on another timezone
 *     still fires at the right moment.
 *  2. The clock. What a person reads ("05:10") and which civil day a prayer
 *     belongs to are both taken from the *location's* IANA zone, never from the
 *     device. Egypt's DST (April to October since 2023) is handled by the
 *     browser's own timezone data through Intl, so nothing here hard-codes an
 *     offset.
 *
 * The solar equations follow the standard formulation used by PrayTimes and
 * adhan; the numbers are checked against a published reference in
 * scripts/verify-prayer-times.mjs.
 */

const DEG = Math.PI / 180;

const sin = (deg) => Math.sin(deg * DEG);
const cos = (deg) => Math.cos(deg * DEG);
const tan = (deg) => Math.tan(deg * DEG);
const arcsin = (x) => Math.asin(x) / DEG;
const arccos = (x) => Math.acos(x) / DEG;
const arctan2 = (y, x) => Math.atan2(y, x) / DEG;
const arccot = (x) => Math.atan(1 / x) / DEG;

const fixAngle = (a) => {
  const r = a - 360 * Math.floor(a / 360);
  return r < 0 ? r + 360 : r;
};

const fixHour = (a) => {
  const r = a - 24 * Math.floor(a / 24);
  return r < 0 ? r + 24 : r;
};

/**
 * Calculation methods. Fajr and Isha are the sun's angle below the horizon.
 * Umm al-Qura does not use an Isha angle: it is a fixed 90 minutes after
 * Maghrib. Asr is a shadow-length rule, standard (Shafi) unless the caller
 * asks for Hanafi.
 */
export const PRAYER_METHODS = {
  EGYPTIAN: { id: 'EGYPTIAN', fajr: 19.5, isha: 17.5 },
  UMM_AL_QURA: { id: 'UMM_AL_QURA', fajr: 18.5, isha: null, ishaMinutes: 90 },
  MWL: { id: 'MWL', fajr: 18, isha: 17 },
  ISNA: { id: 'ISNA', fajr: 15, isha: 15 },
  KARACHI: { id: 'KARACHI', fajr: 18, isha: 18 },
};

export const DEFAULT_METHOD = 'EGYPTIAN';

/** The five prayers in the order they occur. Sunrise is computed but is not a prayer. */
export const PRAYER_ORDER = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'];

const HORIZON = 0.833; // refraction plus the sun's semi-diameter, in degrees

const julianDate = (year, month, day) => {
  let y = year;
  let m = month;
  if (m <= 2) {
    y -= 1;
    m += 12;
  }
  const a = Math.floor(y / 100);
  const b = 2 - a + Math.floor(a / 4);
  return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + day + b - 1524.5;
};

const sunPosition = (jd) => {
  const d = jd - 2451545.0;
  const g = fixAngle(357.529 + 0.98560028 * d);
  const q = fixAngle(280.459 + 0.98564736 * d);
  const l = fixAngle(q + 1.915 * sin(g) + 0.02 * sin(2 * g));
  const e = 23.439 - 0.00000036 * d;
  const declination = arcsin(sin(e) * sin(l));
  const rightAscension = arctan2(cos(e) * sin(l), cos(l)) / 15;
  let equation = q / 15 - fixHour(rightAscension);
  // Into [-12, 12]. Around 20-22 March the sun's true longitude wraps past 360
  // degrees a day before the mean longitude does, which otherwise leaves the
  // equation near +23.9 h instead of -0.1 h and puts noon, and every prayer,
  // a whole day early.
  equation -= 24 * Math.round(equation / 24);
  return { declination, equation };
};

const midDay = (jd, guess) => 12 - sunPosition(jd + guess).equation;

// `angle` is the sun's altitude below the horizon as a positive number (19.5
// for a 19.5-degree Fajr), or a negative altitude for Asr, whose angle is
// already signed. The sign convention is the one PrayTimes and adhan use.
const sunAngleTime = (jd, latitude, angle, guess, beforeNoon) => {
  const { declination } = sunPosition(jd + guess);
  const noon = midDay(jd, guess);
  const cosH =
    (-sin(angle) - sin(declination) * sin(latitude)) / (cos(declination) * cos(latitude));
  // Above the polar circles the sun may never reach the angle. The one-seventh
  // rule is the usual fallback: the night is split into seven parts.
  if (cosH < -1 || cosH > 1) return null;
  const t = arccos(cosH) / 15;
  return beforeNoon ? noon - t : noon + t;
};

const asrAngle = (latitude, declination, factor) =>
  -arccot(factor + tan(Math.abs(latitude - declination)));

/**
 * Asr, with the sun's declination taken at the hour Asr actually falls.
 *
 * One pass at a fixed 13:00 guess is what the older tables do, and around the
 * equinox the declination moves fast enough that the guess lands Asr two
 * minutes out. The second pass costs one more evaluation and closes it.
 */
const asrTime = (jd, latitude, factor) => {
  let guess = 13 / 24;
  let value = null;
  for (let pass = 0; pass < 2; pass += 1) {
    const { declination } = sunPosition(jd + guess);
    value = sunAngleTime(jd, latitude, asrAngle(latitude, declination, factor), guess, false);
    if (value === null) return null;
    guess = value / 24;
  }
  return value;
};

/**
 * The zone offset, in hours, that `timeZone` was using at `instant`.
 * Intl gives the zone's wall clock for an instant; comparing it against the same
 * numbers read as UTC yields the offset, DST included, from the browser's own
 * timezone data.
 */
const formatters = new Map();

const formatterFor = (timeZone, kind) => {
  const key = `${kind}:${timeZone}`;
  let formatter = formatters.get(key);
  if (!formatter) {
    const options =
      kind === 'offset'
        ? { timeZone, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' }
        : kind === 'date'
          ? { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }
          : { timeZone, hourCycle: 'h23', hour: '2-digit', minute: '2-digit' };
    formatter = new Intl.DateTimeFormat('en-US', { ...options, calendar: 'gregory', numberingSystem: 'latn' });
    formatters.set(key, formatter);
  }
  return formatter;
};

export const zoneOffsetHours = (instant, timeZone) => {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    hourCycle: 'h23',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  }).formatToParts(instant);
  const get = (type) => Number(parts.find((p) => p.type === type)?.value);
  const asUtc = Date.UTC(get('year'), get('month') - 1, get('day'), get('hour'), get('minute'), get('second'));
  // The instant carries milliseconds; the wall clock does not. Without flooring
  // the difference comes back as 1.99996 for a two-hour zone.
  const whole = instant.getTime() - (instant.getTime() % 1000);
  return (asUtc - whole) / 3600000;
};

/** The civil date (year, month, day) at `instant` in `timeZone`. */
export const civilDateAt = (instant, timeZone) => {
  const parts = formatterFor(timeZone, 'date').formatToParts(instant);
  const get = (type) => Number(parts.find((p) => p.type === type)?.value);
  return { year: get('year'), month: get('month'), day: get('day') };
};

/** Stable key for a civil date, used for per-day de-duplication. */
export const dayKey = ({ year, month, day }) =>
  `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;

/** The wall clock at `instant` in `timeZone`, as HH:MM with Latin digits. */
export const clockAt = (instant, timeZone) => {
  const parts = formatterFor(timeZone, 'clock').formatToParts(instant);
  const get = (type) => parts.find((p) => p.type === type)?.value || '00';
  return `${get('hour')}:${get('minute')}`;
};

/**
 * Prayer times for one civil date at one place.
 *
 * @param {object} options
 * @param {{year:number,month:number,day:number}} options.date civil date at the location
 * @param {number} options.latitude
 * @param {number} options.longitude east positive
 * @param {string} options.timeZone IANA zone of the location
 * @param {string} [options.method] key of PRAYER_METHODS
 * @param {'STANDARD'|'HANAFI'} [options.asr]
 * @returns {Record<string, {instant: Date, clock: string, hour: number}>}
 */
export const computePrayerTimes = ({
  date,
  latitude,
  longitude,
  timeZone,
  method = DEFAULT_METHOD,
  asr = 'STANDARD',
}) => {
  const params = PRAYER_METHODS[method] || PRAYER_METHODS[DEFAULT_METHOD];
  const { year, month, day } = date;

  // Julian day shifted to the longitude's local midnight, the same convention
  // the solar equations assume.
  const jd = julianDate(year, month, day) - longitude / (15 * 24);
  const noonGuess = 12 / 24;
  const eveningGuess = 18 / 24;

  // Solar hours are "hours of local apparent time at the longitude", so the
  // instant is UTC midnight plus that hour minus longitude/15. Nothing here
  // reads the device clock or its zone.
  // Rounded to the nearest minute. Published timetables differ by a minute in
  // each direction here; rounding up would put us consistently after them.
  // A reminder counts from the minute the person reads, so the instant and the
  // clock are the same number.
  const toInstant = (solarHour) => {
    const exact = Date.UTC(year, month - 1, day) + (solarHour - longitude / 15) * 3600000;
    return new Date(Math.round(exact / 60000) * 60000);
  };

  const raw = {};
  raw.fajr = sunAngleTime(jd, latitude, params.fajr, 5 / 24, true);
  raw.sunrise = sunAngleTime(jd, latitude, HORIZON, 6 / 24, true);
  raw.dhuhr = midDay(jd, noonGuess);

  const shadow = asr === 'HANAFI' ? 2 : 1;
  raw.asr = asrTime(jd, latitude, shadow);

  raw.sunset = sunAngleTime(jd, latitude, HORIZON, eveningGuess, false);
  raw.maghrib = raw.sunset;
  raw.isha = params.ishaMinutes
    ? raw.maghrib + params.ishaMinutes / 60
    : sunAngleTime(jd, latitude, params.isha, eveningGuess, false);

  const times = {};
  for (const key of PRAYER_ORDER) {
    if (raw[key] === null || raw[key] === undefined || Number.isNaN(raw[key])) continue;
    const instant = toInstant(raw[key]);
    times[key] = {
      key,
      instant,
      // The location's own wall clock, which is what a person reads and what
      // DST moves.
      clock: clockAt(instant, timeZone),
    };
  }
  return times;
};

/** True when the sun never reaches the given angles on this date at this place. */
export const hasCompleteDay = (times) => PRAYER_ORDER.every((key) => Boolean(times[key]));
