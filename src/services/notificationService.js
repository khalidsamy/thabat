/**
 * Prayer-anchored reminders.
 *
 * The old version of this file fired four fixed-hour nudges (08:00, 12:00,
 * 14:00, 20:00 device time) and only if a dashboard load happened to land
 * inside that exact hour, so in practice it almost never fired. It also asked
 * for notification permission on every dashboard load, with no explanation.
 *
 * This version is anchored to prayer times instead: a reminder arrives a set
 * number of minutes after a prayer the person picked, computed for the place
 * they are in, and only when today's wird has not been logged yet. It is off
 * until the person turns it on, and it says out loud what it can and cannot do.
 *
 * What it honestly cannot do: deliver anything while Thabat is closed. Without
 * a push service and a server that is always awake, a closed tab or a killed
 * app has no code running to fire a notification. The card in Settings says so.
 */

import {
  computePrayerTimes,
  civilDateAt,
  clockAt,
  dayKey,
  zoneOffsetHours,
  DEFAULT_METHOD,
  PRAYER_METHODS,
} from '../utils/prayerTimes';
import { cityById, nearestCity } from '../utils/prayerCities';

const SETTINGS_KEY = 'thabat_reminders_v1';
const LOG_KEY = 'thabat_reminder_log_v1';

// A reminder that arrives this late is no longer a nudge, it is noise: after
// the grace window the missed one is recorded as missed and stays quiet.
const GRACE_MS = 60 * 60 * 1000;
// Within this window the engine was running when the reminder fell due, so it
// is delivered as a notification rather than as a catch-up line in the app.
const ON_TIME_MS = 90 * 1000;
// Never sleep longer than this between checks, so a clock change, a timezone
// change or a long background stall cannot leave a stale timer in charge.
const MAX_SLEEP_MS = 60 * 1000;
// How many days of "already fired" keys to keep.
const LOG_DAYS = 3;

export const PRAYERS = [
  { key: 'fajr', ar: 'الفجر', en: 'Fajr' },
  { key: 'dhuhr', ar: 'الظهر', en: 'Dhuhr' },
  { key: 'asr', ar: 'العصر', en: 'Asr' },
  { key: 'maghrib', ar: 'المغرب', en: 'Maghrib' },
  { key: 'isha', ar: 'العشاء', en: 'Isha' },
];

export const OFFSET_CHOICES = [0, 5, 10, 15, 30, 45, 60];

const DEFAULT_SETTINGS = {
  version: 1,
  enabled: false,
  // When reminders were switched on. A reminder that fell before this moment is
  // not "missed": it was never promised.
  enabledAt: null,
  prayers: { fajr: true, dhuhr: false, asr: false, maghrib: true, isha: false },
  offsetMinutes: 15,
  method: DEFAULT_METHOD,
  location: null,
};

const isArabicUi = () => {
  try {
    return String(localStorage.getItem('thabat_lang') || 'ar').toLowerCase().startsWith('ar');
  } catch {
    return true;
  }
};

const clampInt = (value, min, max, fallback) => {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, Math.round(n)));
};

/** Read the stored settings, and repair anything that no longer makes sense. */
/** True when Intl can actually use this zone, so a bad string cannot throw later. */
const validZone = (tz) => {
  if (typeof tz !== 'string' || !tz) return false;
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: tz });
    return true;
  } catch {
    return false;
  }
};

/**
 * One pure function that turns anything into usable settings. Storage, the
 * settings card and the tests all go through it, so what is saved and what the
 * engine runs on cannot drift apart.
 */
const normalizeSettings = (candidate) => {
    const parsed = candidate && typeof candidate === 'object' ? candidate : {};
    const prayers = {};
    for (const { key } of PRAYERS) prayers[key] = Boolean(parsed.prayers?.[key]);
    // An empty selection is a real choice: the person turned every reminder off
    // without turning the feature off. Filling it back in would give them two
    // reminders they never asked for.
    const loc = parsed.location;
    const location =
      loc &&
      Number.isFinite(Number(loc.lat)) &&
      Number.isFinite(Number(loc.lon)) &&
      Math.abs(Number(loc.lat)) <= 90 &&
      Math.abs(Number(loc.lon)) <= 180 &&
      validZone(loc.tz)
        ? {
            lat: Number(loc.lat),
            lon: Number(loc.lon),
            tz: loc.tz,
            labelAr: String(loc.labelAr || ''),
            labelEn: String(loc.labelEn || ''),
            source: String(loc.source || 'city'),
            cityId: loc.cityId ? String(loc.cityId) : undefined,
            zoneUnverified: Boolean(loc.zoneUnverified),
          }
        : null;
    return {
      version: 1,
      // Reminders cannot be on without a place to compute times for.
      enabled: Boolean(parsed.enabled) && Boolean(location),
      enabledAt: Number.isFinite(Number(parsed.enabledAt)) ? Number(parsed.enabledAt) : null,
      prayers,
      offsetMinutes: clampInt(parsed.offsetMinutes, 0, 120, 15),
      method: PRAYER_METHODS[parsed.method] ? parsed.method : DEFAULT_METHOD,
      location,
    };
};

const readSettings = () => {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || parsed.version !== 1) {
      return { ...DEFAULT_SETTINGS };
    }
    return normalizeSettings(parsed);
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
};

const writeSettings = (settings) => {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    /* storage full or blocked: the in-memory settings still work this session */
  }
};

const readLog = () => {
  try {
    const raw = localStorage.getItem(LOG_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
};

const writeLog = (log) => {
  try {
    const cutoff = Date.now() - LOG_DAYS * 24 * 60 * 60 * 1000;
    const trimmed = {};
    for (const [key, value] of Object.entries(log)) {
      const stamp = Number(value?.at) || 0;
      if (stamp >= cutoff) trimmed[key] = value;
    }
    localStorage.setItem(LOG_KEY, JSON.stringify(trimmed));
  } catch {
    /* ignore */
  }
};

const addDays = ({ year, month, day }, days) => {
  // Day arithmetic on the civil date, not on a Date object: Egypt's DST change
  // happens at midnight, and adding 24 hours to a Date would skip or repeat an
  // hour on those two days of the year.
  const base = new Date(Date.UTC(year, month - 1, day));
  base.setUTCDate(base.getUTCDate() + days);
  return { year: base.getUTCFullYear(), month: base.getUTCMonth() + 1, day: base.getUTCDate() };
};

class NotificationService {
  constructor() {
    this.settings = readSettings();
    this.listeners = new Set();
    this.timer = null;
    this.firing = new Set();
    this.isDoneToday = null;
    this.started = false;
    this.onVisibility = () => {
      if (typeof document !== 'undefined' && document.visibilityState === 'visible') this.tick();
    };
    this.onOnline = () => this.tick();
  }

  /* ---------------------------------------------------------------- state */

  subscribe(listener) {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  emit() {
    for (const listener of this.listeners) {
      try {
        listener();
      } catch {
        /* a broken listener must not stop the engine */
      }
    }
  }

  getSettings() {
    return this.settings;
  }

  permission() {
    if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
    return Notification.permission;
  }

  /** Everything the settings card needs, computed fresh. */
  snapshot() {
    const settings = this.settings;
    const location = settings.location;
    const permission = this.permission();
    const today = location ? civilDateAt(new Date(), location.tz) : null;
    let times = [];
    let next = null;

    if (location && today) {
      const computed = computePrayerTimes({
        date: today,
        latitude: location.lat,
        longitude: location.lon,
        timeZone: location.tz,
        method: settings.method,
      });
      times = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha']
        .filter((key) => computed[key])
        .map((key) => ({
          key,
          clock: computed[key].clock,
          ar: key === 'sunrise' ? 'الشروق' : PRAYERS.find((p) => p.key === key)?.ar,
          en: key === 'sunrise' ? 'Sunrise' : PRAYERS.find((p) => p.key === key)?.en,
        }));
      next = this.nextReminder();
    }

    // A prayer the sun never reaches on this date (high latitude in summer) has
    // no time to remind after. Saying so is better than a selected chip that
    // silently does nothing.
    const unavailable = location
      ? PRAYERS.filter((p) => settings.prayers[p.key] && !times.some((t) => t.key === p.key)).map((p) => p.key)
      : [];

    return {
      settings,
      permission,
      today: today ? dayKey(today) : null,
      times,
      next,
      preview: next ? this.copyFor({ prayer: next.prayer }) : null,
      unavailable,
      active:
        settings.enabled &&
        permission === 'granted' &&
        Boolean(location) &&
        Object.values(settings.prayers).some(Boolean),
    };
  }

  /** Every reminder this engine would fire for today and tomorrow, in order. */
  schedule() {
    const { settings } = this;
    const location = settings.location;
    if (!location) return [];
    const today = civilDateAt(new Date(), location.tz);
    const out = [];
    for (const offset of [0, 1]) {
      const date = addDays(today, offset);
      const key = dayKey(date);
      const times = computePrayerTimes({
        date,
        latitude: location.lat,
        longitude: location.lon,
        timeZone: location.tz,
        method: settings.method,
      });
      for (const { key: prayer } of PRAYERS) {
        if (!settings.prayers[prayer] || !times[prayer]) continue;
        const base = times[prayer].instant.getTime();
        // A time the sun never reaches comes back missing, and anything
        // non-finite must never reach the timer: setTimeout(fn, NaN) fires
        // immediately, which would turn the scheduler into a busy loop.
        if (!Number.isFinite(base)) continue;
        const at = new Date(base + settings.offsetMinutes * 60000);
        // The reminder must stay on the prayer's own day. An offset that pushes
        // it past midnight would make "today's wird" mean a different day, so
        // that combination is not scheduled. A prayer that itself falls after
        // midnight (Isha at high latitude in summer) keeps its reminder.
        const prayerDay = dayKey(civilDateAt(new Date(base), location.tz));
        if (dayKey(civilDateAt(at, location.tz)) !== prayerDay) continue;
        out.push({
          key: `${key}:${prayer}`,
          day: key,
          prayer,
          at,
          clock: clockAt(at, location.tz),
        });
      }
    }
    return out.sort((a, b) => a.at - b.at);
  }

  nextReminder() {
    const now = Date.now();
    const upcoming = this.schedule().find((entry) => entry.at.getTime() > now);
    if (!upcoming) return null;
    return {
      prayer: upcoming.prayer,
      clock: upcoming.clock,
      at: upcoming.at.toISOString(),
    };
  }

  /* -------------------------------------------------------------- settings */

  updateSettings(patch) {
    const next = { ...this.settings, ...patch };
    if (patch.enabled === true && !this.settings.enabled) next.enabledAt = Date.now();
    if (patch.enabled === false) next.enabledAt = null;
    if (patch.prayers) {
      const prayers = {};
      for (const { key } of PRAYERS) prayers[key] = Boolean(patch.prayers[key]);
      next.prayers = prayers;
    }
    this.settings = normalizeSettings(next);
    writeSettings(this.settings);
    this.emit();
    this.restart();
    return this.settings;
  }

  setLocation(location) {
    return this.updateSettings({ location });
  }

  /* ------------------------------------------------------------ permission */

  async requestPermission() {
    if (this.permission() === 'unsupported') return 'unsupported';
    if (Notification.permission === 'granted') return 'granted';
    let result = 'denied';
    try {
      result = await Notification.requestPermission();
    } catch {
      result = 'denied';
    }
    this.emit();
    this.restart();
    return result;
  }

  /* -------------------------------------------------------------- location */

  /**
   * Ask the device where it is, once, from a tap.
   * Returns { ok, location } or { ok:false, reason } and never throws.
   */
  async locate() {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      return { ok: false, reason: 'unsupported' };
    }
    return new Promise((resolve) => {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          // 0.1 degrees is about 11 km: far more than a prayer time needs, and
          // it keeps a precise position from being stored on the device.
          const lat = Math.round(position.coords.latitude * 10) / 10;
          const lon = Math.round(position.coords.longitude * 10) / 10;
          const near = nearestCity(lat, lon);
          const deviceZone =
            (typeof Intl !== 'undefined' && Intl.DateTimeFormat().resolvedOptions().timeZone) || 'UTC';
          const city = near?.city || null;
          // A GPS fix carries no timezone. A known place near it does. Without
          // one, the device zone is only trusted when it is plausible for the
          // longitude: a phone set to the wrong zone would otherwise put the
          // times an hour or more away from the clock the person reads.
          let zoneUnverified = false;
          let zone = city ? city.tz : deviceZone;
          if (!city) {
            try {
              const solar = lon / 15;
              const offset = zoneOffsetHours(new Date(), deviceZone);
              if (Math.abs(offset - solar) > 5) zoneUnverified = true;
            } catch {
              zoneUnverified = true;
            }
          }
          resolve({
            ok: true,
            location: {
              lat,
              lon,
              tz: zone,
              labelAr: city ? `قريب من ${city.ar}` : 'موقعك الحالي',
              labelEn: city ? `Near ${city.en}` : 'Your location',
              source: city ? 'gps-near-city' : 'gps',
              cityId: city ? city.id : undefined,
              zoneUnverified,
            },
          });
        },
        (error) => {
          const denied = error?.code === 1;
          resolve({ ok: false, reason: denied ? 'denied' : 'unavailable' });
        },
        { enableHighAccuracy: false, timeout: 10000, maximumAge: 15 * 60 * 1000 },
      );
    });
  }

  locationFromCity(cityId) {
    const city = cityById(cityId);
    if (!city) return null;
    return {
      lat: city.lat,
      lon: city.lon,
      tz: city.tz,
      labelAr: city.ar,
      labelEn: city.en,
      source: 'city',
      cityId: city.id,
    };
  }

  /* --------------------------------------------------------------- engine */

  start({ isDoneToday } = {}) {
    this.isDoneToday = typeof isDoneToday === 'function' ? isDoneToday : this.isDoneToday;
    if (this.started) {
      this.tick();
      return;
    }
    this.started = true;
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', this.onVisibility);
    }
    if (typeof window !== 'undefined') {
      window.addEventListener('online', this.onOnline);
      window.addEventListener('focus', this.onOnline);
    }
    this.tick();
  }

  restart() {
    if (!this.started) return;
    this.tick();
  }

  stop() {
    this.started = false;
    this.clearTimer();
    if (typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', this.onVisibility);
    }
    if (typeof window !== 'undefined') {
      window.removeEventListener('online', this.onOnline);
      window.removeEventListener('focus', this.onOnline);
    }
  }

  clearTimer() {
    if (this.timer) {
      clearTimeout(this.timer);
      this.timer = null;
    }
  }

  tick() {
    this.clearTimer();
    if (!this.started) return;
    const { enabled, location } = this.settings;
    if (!enabled || !location) return;

    let next = null;
    try {
      const now = Date.now();
      const log = readLog();
      const enabledAt = this.settings.enabledAt || 0;
      const hidden = typeof document !== 'undefined' && document.visibilityState === 'hidden';

      for (const entry of this.schedule()) {
        const at = entry.at.getTime();
        if (!Number.isFinite(at)) continue;
        if (at > now) {
          next = entry;
          break;
        }
        if (log[entry.key]) continue;
        // A reminder that passed before the feature was switched on was never
        // promised, so it is not reported as missed either.
        if (at < enabledAt) {
          log[entry.key] = { state: 'before-enable', at };
          writeLog(log);
          continue;
        }
        if (now - at <= GRACE_MS) {
          // The channel follows what the person can actually see. A reminder
          // that fell while the screen was showing Thabat is a line in the app;
          // one that fell while the tab was hidden still needs the system to
          // surface it, even if it is a few minutes old.
          const late = now - at;
          this.deliver(entry, { late, inApp: late > ON_TIME_MS && !hidden });
        } else {
          log[entry.key] = { state: 'missed', at };
          writeLog(log);
        }
      }
    } catch (error) {
      // One bad zone or one thrown host callback must not end the chain: the
      // timer is re-armed below whatever happened.
      console.warn('Reminder tick failed:', error);
    } finally {
      let delay = MAX_SLEEP_MS;
      if (next) {
        delay = Math.max(1000, Math.min(next.at.getTime() - Date.now(), MAX_SLEEP_MS));
        if (!Number.isFinite(delay)) delay = MAX_SLEEP_MS;
      }
      if (this.needsRetry) {
        this.needsRetry = false;
        delay = Math.min(delay, 15000);
      }
      this.timer = setTimeout(() => this.tick(), delay);
      this.emitChanged();
    }
  }

  /**
   * Tell the card something changed, and only then. A re-render every minute for
   * an unchanged card is noise.
   */
  emitChanged() {
    const snapshot = this.snapshot();
    const signature = JSON.stringify({
      enabled: snapshot.settings.enabled,
      permission: snapshot.permission,
      location: snapshot.settings.location,
      prayers: snapshot.settings.prayers,
      offset: snapshot.settings.offsetMinutes,
      method: snapshot.settings.method,
      next: snapshot.next?.at || null,
    });
    if (signature === this.lastSignature) return;
    this.lastSignature = signature;
    this.emit();
  }

  /**
   * The exact words a reminder uses. Kept in one place so the card can show the
   * person what will arrive before it arrives.
   */
  copyFor({ prayer, late = 0, test = false } = {}) {
    // Arabic counts minutes by case: one is دقيقة واحدة, two is دقيقتين, three to
    // ten take the plural, eleven and up go back to the singular.
    const minutesAr = (n) => {
      if (n === 1) return 'دقيقة واحدة';
      if (n === 2) return 'دقيقتين';
      if (n >= 3 && n <= 10) return `${n} دقائق`;
      return `${n} دقيقة`;
    };
    const ar = isArabicUi();
    const meta = PRAYERS.find((p) => p.key === prayer);
    const name = ar ? meta?.ar : meta?.en;
    const offset = this.settings.offsetMinutes;

    if (test) {
      return {
        title: ar ? 'إشعار تجريبي من ثبات' : 'Test notification from Thabat',
        body: ar
          ? 'هكذا سيصلك تذكير الورد. يمكنك إيقافه من الإعدادات في أي وقت.'
          : 'This is how a wird reminder arrives. You can turn it off in Settings at any time.',
      };
    }
    if (late > 5 * 60 * 1000) {
      return {
        title: ar ? `فات تذكير ${name}` : `You missed the ${name} reminder`,
        body: ar
          ? 'لم يُسجَّل ورد اليوم بعد. صفحة واحدة الآن تحفظ ما حفظته.'
          : "Today's wird is not logged yet. One page now keeps what you memorised.",
      };
    }
    return {
      title: ar ? `تذكير بعد صلاة ${name}` : `Reminder after ${name}`,
      body:
        offset > 0
          ? ar
            ? `مضت ${minutesAr(offset)} على صلاة ${name}. ابدأ ورد اليوم ليبقى حفظك ثابتًا.`
            : `${offset} ${offset === 1 ? 'minute has' : 'minutes have'} passed since ${name}. Start today's wird to keep your memorisation steady.`
          : ar
            ? `حان وقت صلاة ${name}. ابدأ ورد اليوم ليبقى حفظك ثابتًا.`
            : `${name} has begun. Start today's wird to keep your memorisation steady.`,
    };
  }

  async deliver(entry, { late = 0, test = false, inApp = false } = {}) {
    const dedupe = test ? `test-${Date.now()}` : entry.key;
    if (this.firing.has(dedupe)) return;
    this.firing.add(dedupe);
    try {
      const log = readLog();
      if (!test && log[entry.key]) return 'skipped';
      if (this.permission() !== 'granted' && !inApp) {
        if (!test) {
          log[entry.key] = { state: 'no-permission', at: Date.now() };
          writeLog(log);
        }
        return 'no-permission';
      }
      // Already done for today: the reminder has nothing to add. `undefined`
      // means the host does not know yet (its data has not loaded), and an
      // unknown is not a reason to nag: leave the reminder unlogged and let the
      // next tick ask again.
      if (!test) {
        const done = this.isDoneToday?.(entry.day);
        if (done === true) {
          log[entry.key] = { state: 'already-done', at: Date.now() };
          writeLog(log);
          return 'already-done';
        }
        if (done === undefined) {
          // The host has not loaded its data yet. Ask again shortly instead of
          // waiting a full minute or, worse, guessing.
          this.needsRetry = true;
          return 'unknown';
        }
      }

      const ar = isArabicUi();
      const { title, body } = this.copyFor({ prayer: entry.prayer, late, test });

      const options = {
        body,
        icon: '/ThabatLogo.png',
        badge: '/ThabatLogo.png',
        dir: ar ? 'rtl' : 'ltr',
        lang: ar ? 'ar' : 'en',
        tag: test ? 'thabat-reminder-test' : `thabat-reminder-${entry.key}`,
        data: { url: '/dashboard' },
      };

      const shown = inApp ? this.showInApp(title, body) : await this.show(title, options);
      if (!test) {
        log[entry.key] = { state: shown ? (inApp ? 'caught-up' : 'fired') : 'failed', at: Date.now() };
        writeLog(log);
      }
      this.emitChanged();
      return shown ? 'shown' : 'failed';
    } finally {
      this.firing.delete(dedupe);
    }
  }

  /**
   * A catch-up line inside the app, for a reminder that passed while the app was
   * closed. Same words as a notification, on the screen the person is already
   * looking at, dismissed with one tap.
   */
  showInApp(title, body) {
    if (typeof document === 'undefined') return false;
    try {
      document.getElementById('thabat-reminder-catchup')?.remove();
      const ar = isArabicUi();
      const box = document.createElement('div');
      box.id = 'thabat-reminder-catchup';
      box.setAttribute('role', 'status');
      box.dir = ar ? 'rtl' : 'ltr';
      box.style.cssText =
        'position:fixed;z-index:9998;left:12px;right:12px;bottom:96px;max-width:520px;margin:0 auto;' +
        'border-radius:16px;border:1px solid rgba(148,163,184,.35);background:#111c24;color:#e5eef2;' +
        'padding:12px 14px;box-shadow:0 10px 30px rgba(0,0,0,.35);font:14px/1.5 system-ui,sans-serif;';
      const heading = document.createElement('p');
      heading.textContent = title;
      heading.style.cssText = 'margin:0 0 4px;font-weight:700;';
      const text = document.createElement('p');
      text.textContent = body;
      text.style.cssText = 'margin:0;opacity:.85;';
      const close = document.createElement('button');
      close.type = 'button';
      close.textContent = ar ? 'حسنًا' : 'OK';
      close.style.cssText =
        'margin-top:10px;border-radius:10px;border:1px solid rgba(148,163,184,.35);' +
        'background:transparent;color:inherit;padding:6px 14px;font:inherit;cursor:pointer;';
      close.addEventListener('click', () => box.remove());
      box.append(heading, text, close);
      document.body.appendChild(box);
      setTimeout(() => box.remove(), 60000);
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Show a notification through the service worker.
   * Chrome on Android throws on `new Notification()`, so the worker is the
   * primary path and the constructor is only a fallback.
   */
  async show(title, options) {
    try {
      if (typeof navigator !== 'undefined' && navigator.serviceWorker) {
        const registration =
          (await navigator.serviceWorker.getRegistration()) ||
          (await Promise.race([
            navigator.serviceWorker.ready,
            new Promise((resolve) => setTimeout(() => resolve(null), 3000)),
          ]));
        if (registration?.showNotification) {
          await registration.showNotification(title, options);
          return true;
        }
      }
    } catch {
      /* fall through to the constructor */
    }
    try {
      if (typeof window !== 'undefined' && 'Notification' in window) {
        const notification = new Notification(title, options);
        notification.onclick = () => {
          try {
            window.focus();
          } catch {
            /* ignore */
          }
        };
        return true;
      }
    } catch {
      /* nothing else to try */
    }
    return false;
  }

  async sendTest() {
    if (this.permission() === 'unsupported') return { ok: false, reason: 'unsupported' };
    if (this.permission() !== 'granted') return { ok: false, reason: 'denied' };
    const result = await this.deliver({ key: 'test', day: null, prayer: null }, { test: true });
    return result === 'shown' ? { ok: true } : { ok: false, reason: 'not-shown' };
  }
}

const notificationService = new NotificationService();

export default notificationService;
