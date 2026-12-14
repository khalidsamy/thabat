import { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Bell, BellOff, Clock3, MapPin, Send, TriangleAlert } from 'lucide-react';
import notificationService, { OFFSET_CHOICES, PRAYERS } from '../services/notificationService';
import { EGYPT, ELSEWHERE, cityById } from '../utils/prayerCities';
import { useTr } from '../i18n/tr';

/**
 * The settings card for prayer-anchored reminders.
 *
 * It shows the state it is actually in, not the state the person wishes it were
 * in: a refused permission reads as refused, with the way back spelled out, and
 * the card always says what a reminder can and cannot reach.
 */
const PrayerReminderCard = () => {
  const tr = useTr();
  const [snap, setSnap] = useState(() => notificationService.snapshot());
  const [busy, setBusy] = useState(false);
  const [placeError, setPlaceError] = useState('');
  const [showCities, setShowCities] = useState(false);

  useEffect(() => notificationService.subscribe(() => setSnap(notificationService.snapshot())), []);

  const { settings, permission, times, next, preview, active, unavailable } = snap;
  const { prayers, location, offsetMinutes, method } = settings;
  const noneChosen = !PRAYERS.some((p) => prayers[p.key]);

  const offsetLabel = (minutes) =>
    minutes === 0 ? tr('At the prayer', 'مع الأذان') : tr(`${minutes} minutes after`, `بعد ${minutes} دقيقة`);

  const placeName = location
    ? (tr(location.labelEn, location.labelAr) || location.tz)
    : '';

  const zoneLabel = useMemo(() => {
    if (!location) return '';
    // Name the clock the times are shown in, because a phone can be set to a
    // different timezone from the place it is in.
    const place = tr(location.labelEn, location.labelAr) || location.tz;
    return tr(`Times in ${place}`, `المواقيت بتوقيت ${place}`);
  }, [location, tr]);

  const handleToggle = async () => {
    if (busy) return;
    setBusy(true);
    try {
      if (settings.enabled) {
        notificationService.updateSettings({ enabled: false });
        return;
      }
      notificationService.updateSettings({ enabled: true });
      // The permission prompt has to come from this tap, so it is asked here and
      // nowhere else in the app.
      if (notificationService.permission() === 'default') {
        await notificationService.requestPermission();
      }
    } finally {
      setBusy(false);
    }
  };

  const handleLocate = async () => {
    if (busy) return;
    setBusy(true);
    setPlaceError('');
    try {
      const result = await notificationService.locate();
      if (result.ok) {
        notificationService.setLocation(result.location);
        setShowCities(false);
      } else {
        setPlaceError(
          result.reason === 'denied'
            ? tr(
                'The browser refused the location. Pick your city below, or allow location for this site in the browser settings.',
                'رفض المتصفح تحديد الموقع. اختر مدينتك من القائمة، أو اسمح بالموقع لهذا الموقع من إعدادات المتصفح.',
              )
            : tr(
                'The location could not be read. Pick your city below.',
                'تعذّر تحديد الموقع. اختر مدينتك من القائمة.',
              ),
        );
        setShowCities(true);
      }
    } finally {
      setBusy(false);
    }
  };

  const handleCity = (cityId) => {
    const nextLocation = notificationService.locationFromCity(cityId);
    if (!nextLocation) return;
    setPlaceError('');
    setShowCities(false);
    notificationService.setLocation(nextLocation);
  };

  const togglePrayer = (key) => {
    // Clearing the last one is allowed: it means "no reminders", and filling it
    // back in would give the person a reminder they did not choose.
    notificationService.updateSettings({ prayers: { ...prayers, [key]: !prayers[key] } });
  };

  return (
    <motion.section
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.34, delay: 0.12 }}
      className="rounded-2xl border border-[color:var(--theme-border)] bg-[color:var(--theme-surface-raised)] p-5 sm:p-8"
    >
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-2">
          <p className="text-[0.6875rem] font-bold tracking-[0.08em] text-[color:var(--theme-text-muted)]">{tr('Reminders', 'التذكير')}</p>
          <h2 className="text-xl font-black text-foreground">{tr('A reminder after a prayer', 'تذكير بعد الصلاة')}</h2>
          <p className="max-w-xl text-sm text-[color:var(--theme-text-muted)]">
            {tr(
              'One reminder after a prayer you choose, so the day does not pass without your wird. It never comes before a prayer, and it stays quiet once today is logged.',
              'تذكير واحد بعد صلاة تختارها، حتى لا يمر اليوم دون وردك. لا يأتي قبل الصلاة أبدًا، ويصمت إذا سجّلت ورد اليوم.',
            )}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-xs font-bold text-[color:var(--theme-text-muted)]">
            {/* Blocked is its own state: calling it "on" while the browser
                refuses every notification would be a claim the app cannot keep. */}
            {permission === 'denied'
              ? tr('Blocked', 'موقوف')
              : settings.enabled
                ? tr('On', 'مفعّل')
                : tr('Off', 'متوقف')}
          </span>
          <button
            type="button"
            role="switch"
            aria-checked={settings.enabled && permission !== 'denied'}
            aria-label={tr('Prayer reminders', 'تذكير الصلاة')}
            onClick={handleToggle}
            disabled={busy || permission === 'unsupported'}
            className={`relative inline-flex h-7 min-h-0 w-12 min-w-0 shrink-0 items-center rounded-full border px-0.5 transition-colors disabled:opacity-50 ${
              settings.enabled && permission !== 'denied'
                ? 'border-[color:var(--theme-accent)] bg-[color:var(--theme-accent)]'
                : 'border-[color:var(--theme-border-strong)] bg-[color:var(--theme-inset)]'
            }`}
          >
            <span
              className={`block h-5 w-5 rounded-full bg-[color:var(--theme-background)] transition-transform ${
                settings.enabled && permission !== 'denied'
                  ? 'translate-x-[24px] rtl:-translate-x-[24px]'
                  : 'translate-x-0'
              }`}
            />
          </button>
        </div>
      </div>

      {permission === 'unsupported' && (
        <p className="rounded-xl border border-[color:var(--theme-border)] bg-[color:var(--theme-inset)] px-4 py-3 text-sm text-[color:var(--theme-text-soft)]">
          {tr(
            'This browser cannot show notifications, so reminders stay off here.',
            'هذا المتصفح لا يدعم الإشعارات، لذلك يبقى التذكير متوقفًا هنا.',
          )}
        </p>
      )}

      {permission === 'denied' && (
        <div className="mb-4 flex items-start gap-3 rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-sm text-[color:var(--theme-text-soft)]">
          <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" aria-hidden="true" />
          <p>
            {tr(
              'Notifications are blocked for Thabat in this browser. Open the site settings in your browser, allow notifications, then reload this page. Nothing is sent while they stay blocked.',
              'الإشعارات مرفوضة لثبات في هذا المتصفح. افتح إعدادات الموقع في المتصفح، واسمح بالإشعارات، ثم أعد تحميل الصفحة. لا يُرسل شيء ما دامت مرفوضة.',
            )}
          </p>
        </div>
      )}

      {settings.enabled && permission === 'default' && (
        <div className="mb-4 flex flex-col gap-3 rounded-xl border border-[color:var(--theme-border)] bg-[color:var(--theme-inset)] px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-[color:var(--theme-text-soft)]">
            {tr(
              'The browser has not been asked yet. Allow notifications so a reminder can reach you.',
              'لم يُطلب من المتصفح السماح بعد. اسمح بالإشعارات حتى يصلك التذكير.',
            )}
          </p>
          <button
            type="button"
            onClick={() => notificationService.requestPermission()}
            className="shrink-0 rounded-xl bg-[color:var(--theme-accent)] px-4 py-2 text-sm font-bold text-[color:var(--theme-background)]"
          >
            {tr('Allow notifications', 'السماح بالإشعارات')}
          </button>
        </div>
      )}

      {settings.enabled && (
        <div className="space-y-5">
          {/* Place */}
          <div className="rounded-xl border border-[color:var(--theme-border)] bg-[color:var(--theme-inset)] p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex min-w-0 items-center gap-2">
                <MapPin className="h-4 w-4 shrink-0 text-[color:var(--theme-accent)]" aria-hidden="true" />
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-foreground">
                    {placeName || tr('No place yet', 'لا يوجد موقع بعد')}
                  </p>
                  <p className="truncate text-xs text-[color:var(--theme-text-muted)]">{zoneLabel}</p>
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  onClick={handleLocate}
                  disabled={busy}
                  className="rounded-xl border border-[color:var(--theme-border-strong)] px-3 py-1.5 text-xs font-bold text-foreground disabled:opacity-50"
                >
                  {tr('Use my location', 'استخدم موقعي')}
                </button>
                <button
                  type="button"
                  onClick={() => setShowCities((open) => !open)}
                  className="rounded-xl border border-[color:var(--theme-border-strong)] px-3 py-1.5 text-xs font-bold text-foreground"
                >
                  {tr('Pick a city', 'اختر مدينة')}
                </button>
              </div>
            </div>

            {placeError && <p className="mt-3 text-xs text-amber-500">{placeError}</p>}

            {showCities && (
              <label className="mt-3 block">
                <span className="text-[0.6875rem] font-bold tracking-[0.08em] text-[color:var(--theme-text-muted)]">{tr('City', 'المدينة')}</span>
                <select
                  className="mt-1 w-full rounded-xl border border-[color:var(--theme-border-strong)] bg-[color:var(--theme-surface-input)] px-3 py-2 text-sm text-foreground"
                  value={location?.cityId || ''}
                  onChange={(event) => handleCity(event.target.value)}
                >
                  <option value="" disabled>
                    {tr('Choose your city', 'اختر مدينتك')}
                  </option>
                  <optgroup label={tr('Egypt', 'مصر')}>
                    {EGYPT.map((city) => (
                      <option key={city.id} value={city.id}>
                        {tr(city.en, city.ar)}
                      </option>
                    ))}
                  </optgroup>
                  <optgroup label={tr('Elsewhere', 'خارج مصر')}>
                    {ELSEWHERE.map((city) => (
                      <option key={city.id} value={city.id}>
                        {tr(city.en, city.ar)}
                      </option>
                    ))}
                  </optgroup>
                </select>
              </label>
            )}

            {!location && (
              <p className="mt-3 text-xs leading-relaxed text-amber-500">
                {tr(
                  'Reminders cannot be scheduled until a place is set. Use your location, or pick your city.',
                  'لا يمكن جدولة التذكير قبل تحديد المكان. استخدم موقعك، أو اختر مدينتك.',
                )}
              </p>
            )}

            {location && (
              <p className="mt-3 text-xs text-[color:var(--theme-text-muted)]">
                {tr(
                  'The place stays on this device. It is only used to compute the times below.',
                  'الموقع يبقى على هذا الجهاز، ويُستخدم لحساب المواقيت أدناه فقط.',
                )}
              </p>
            )}
          </div>

          {/* Prayers */}
          <div>
            <p className="text-[0.6875rem] font-bold tracking-[0.08em] text-[color:var(--theme-text-muted)] mb-2">{tr('Remind me after', 'ذكّرني بعد')}</p>
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
              {PRAYERS.map((prayer) => {
                const on = prayers[prayer.key];
                return (
                  <button
                    key={prayer.key}
                    type="button"
                    onClick={() => togglePrayer(prayer.key)}
                    aria-pressed={on}
                    className={`rounded-xl border px-2 py-2 text-sm font-bold transition-colors ${
                      on
                        ? 'border-[color:var(--theme-accent)] bg-[color:var(--theme-accent-soft)] text-foreground'
                        : 'border-[color:var(--theme-border)] bg-[color:var(--theme-surface-muted)] text-[color:var(--theme-text-muted)]'
                    }`}
                  >
                    {tr(prayer.en, prayer.ar)}
                  </button>
                );
              })}
            </div>
          </div>

          {noneChosen && (
            <p className="rounded-xl border border-[color:var(--theme-border)] bg-[color:var(--theme-inset)] px-4 py-3 text-xs leading-relaxed text-[color:var(--theme-text-soft)]">
              {tr(
                'No prayer is selected, so no reminder is scheduled. Pick at least one above.',
                'لم تُحدَّد أي صلاة، لذلك لا يوجد تذكير مجدول. اختر صلاة واحدة على الأقل أعلاه.',
              )}
            </p>
          )}

          {/* Offset and method */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="block">
              <span className="text-[0.6875rem] font-bold tracking-[0.08em] text-[color:var(--theme-text-muted)]">{tr('How long after', 'كم بعد الأذان')}</span>
              <select
                className="mt-1 w-full rounded-xl border border-[color:var(--theme-border-strong)] bg-[color:var(--theme-surface-input)] px-3 py-2 text-sm text-foreground"
                value={offsetMinutes}
                onChange={(event) =>
                  notificationService.updateSettings({ offsetMinutes: Number(event.target.value) })
                }
              >
                {OFFSET_CHOICES.map((minutes) => (
                  <option key={minutes} value={minutes}>
                    {offsetLabel(minutes)}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="text-[0.6875rem] font-bold tracking-[0.08em] text-[color:var(--theme-text-muted)]">{tr('Calculation', 'طريقة الحساب')}</span>
              <select
                className="mt-1 w-full rounded-xl border border-[color:var(--theme-border-strong)] bg-[color:var(--theme-surface-input)] px-3 py-2 text-sm text-foreground"
                value={method}
                onChange={(event) => notificationService.updateSettings({ method: event.target.value })}
              >
                <option value="EGYPTIAN">{tr('Egyptian General Authority', 'الهيئة المصرية العامة للمساحة')}</option>
                <option value="UMM_AL_QURA">{tr('Umm al-Qura', 'أم القرى')}</option>
                <option value="MWL">{tr('Muslim World League', 'رابطة العالم الإسلامي')}</option>
                <option value="ISNA">{tr('ISNA (North America)', 'الجمعية الإسلامية لأمريكا الشمالية')}</option>
                <option value="KARACHI">{tr('University of Karachi', 'جامعة كراتشي')}</option>
              </select>
            </label>
          </div>

          {/* Today's times */}
          {times.length > 0 && (
            <div>
              <p className="text-[0.6875rem] font-bold tracking-[0.08em] text-[color:var(--theme-text-muted)] mb-2">{tr("Today's times", 'مواقيت اليوم')}</p>
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
                {times.map((time) => (
                  <div
                    key={time.key}
                    className="rounded-xl border border-[color:var(--theme-border)] bg-[color:var(--theme-surface-muted)] px-2 py-2 text-center"
                  >
                    <p className="text-[11px] font-bold text-[color:var(--theme-text-muted)]">
                      {tr(time.en, time.ar)}
                    </p>
                    <p className="text-sm font-black tabular-nums text-foreground">{time.clock}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {unavailable?.length > 0 && (
            <p className="rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-xs leading-relaxed text-[color:var(--theme-text-soft)]">
              {tr(
                `${unavailable.map((k) => PRAYERS.find((p) => p.key === k)?.en).join(' and ')} cannot be computed for this place on this date, so no reminder follows it here.`,
                `لا يمكن حساب وقت ${unavailable.map((k) => PRAYERS.find((p) => p.key === k)?.ar).join(' و')} في هذا المكان في هذا التاريخ، فلا يصلك تذكير بعده.`,
              )}
            </p>
          )}

          {location?.zoneUnverified && (
            <p className="rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-xs leading-relaxed text-[color:var(--theme-text-soft)]">
              {tr(
                'This location has no known city near it, so the times are shown in your device timezone. Check that the phone clock is set to local time.',
                'لا توجد مدينة معروفة قريبة من هذا الموقع، لذلك تُعرض المواقيت بتوقيت جهازك. تأكد أن ساعة الهاتف مضبوطة على التوقيت المحلي.',
              )}
            </p>
          )}

          {/* The words, before they arrive */}
          {preview && (
            <div className="rounded-xl border border-[color:var(--theme-border)] bg-[color:var(--theme-inset)] p-3">
              <p className="text-[0.6875rem] font-bold tracking-[0.08em] text-[color:var(--theme-text-muted)] mb-2">{tr('This is what will arrive', 'هكذا سيصلك التذكير')}</p>
              <div className="rounded-xl border border-[color:var(--theme-border-strong)] bg-[color:var(--theme-surface-raised)] p-3">
                <div className="mb-1 flex items-center gap-2">
                  <img src="/ThabatLogo.png" alt="" className="h-4 w-4 rounded" />
                  <span className="text-[11px] font-bold text-[color:var(--theme-text-muted)]">
                    {tr('Thabat · now', 'ثبات · الآن')}
                  </span>
                </div>
                <p className="text-sm font-bold text-foreground">{preview.title}</p>
                <p className="mt-0.5 text-xs leading-relaxed text-[color:var(--theme-text-soft)]">
                  {preview.body}
                </p>
              </div>
            </div>
          )}

          {/* Next reminder + test */}
          <div className="flex flex-col gap-3 rounded-xl border border-[color:var(--theme-border)] bg-[color:var(--theme-inset)] px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2 text-sm text-[color:var(--theme-text-soft)]">
              {active ? (
                <Bell className="h-4 w-4 shrink-0 text-[color:var(--theme-accent)]" aria-hidden="true" />
              ) : (
                <BellOff className="h-4 w-4 shrink-0 text-[color:var(--theme-text-muted)]" aria-hidden="true" />
              )}
              <span>
                {next
                  ? tr(
                      `Next reminder ${next.clock}, after ${PRAYERS.find((p) => p.key === next.prayer)?.en}.`,
                      `التذكير القادم ${next.clock}، بعد ${PRAYERS.find((p) => p.key === next.prayer)?.ar}.`,
                    )
                  : tr('No reminder scheduled yet.', 'لا يوجد تذكير مجدول بعد.')}
              </span>
            </div>
            <button
              type="button"
              onClick={() => notificationService.sendTest()}
              disabled={permission !== 'granted'}
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-[color:var(--theme-border-strong)] px-3 py-2 text-xs font-bold text-foreground disabled:opacity-50"
            >
              <Send className="h-3.5 w-3.5" aria-hidden="true" />
              {tr('Send a test now', 'إرسال تجربة الآن')}
            </button>
          </div>

          <p className="flex items-start gap-2 text-xs leading-relaxed text-[color:var(--theme-text-muted)]">
            <Clock3 className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>
              {tr(
                'A reminder arrives while Thabat is open on your screen. Once the app is closed, nothing arrives, and the test button below only proves what happens while you are looking at it. Delivering reminders to a closed app needs a push service, which this version does not have.',
                'يصل التذكير وثبات مفتوح على شاشتك. بعد إغلاق التطبيق لا يصلك شيء، وزر التجربة أدناه لا يثبت إلا ما يحدث أمامك الآن. إيصال التذكير إلى تطبيق مغلق يحتاج خدمة إشعارات خارجية، وهذه النسخة لا تملكها.',
              )}
            </span>
          </p>
        </div>
      )}
    </motion.section>
  );
};

export default PrayerReminderCard;
