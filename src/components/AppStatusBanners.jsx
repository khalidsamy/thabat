import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { WifiOff, RefreshCw } from 'lucide-react';

/**
 * Two small status banners, both honest about what the app does:
 *  - Offline: writes (reviews, progress, errors) are sent straight to the
 *    server and are not queued, so while offline nothing is being saved.
 *  - Update available: a new build took over the service worker while this tab
 *    was open; the tab keeps running the old code until it is reloaded.
 */
const AppStatusBanners = () => {
  const { i18n } = useTranslation();
  const ar = (i18n.language || 'ar').startsWith('ar');
  const [online, setOnline] = useState(() => (typeof navigator === 'undefined' ? true : navigator.onLine));
  const [updateReady, setUpdateReady] = useState(false);

  useEffect(() => {
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    return () => {
      window.removeEventListener('online', on);
      window.removeEventListener('offline', off);
    };
  }, []);

  useEffect(() => {
    if (!('serviceWorker' in navigator)) return undefined;
    // First visit has no controller; its claim is not an update.
    if (!navigator.serviceWorker.controller) return undefined;
    const onChange = () => setUpdateReady(true);
    navigator.serviceWorker.addEventListener('controllerchange', onChange);
    return () => navigator.serviceWorker.removeEventListener('controllerchange', onChange);
  }, []);

  return (
    <>
      {!online && (
        <div
          role="status"
          aria-live="polite"
          className="sticky inset-x-0 top-0 z-[60] flex items-center justify-center gap-2 bg-amber-500 px-4 py-2 text-center text-sm font-bold text-slate-900"
        >
          <WifiOff className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>
            {ar
              ? 'أنت غير متصل. التقدم الجديد لن يُحفظ حتى يعود الاتصال.'
              : 'You are offline. New progress will not be saved until you reconnect.'}
          </span>
        </div>
      )}
      {updateReady && (
        <div
          role="status"
          aria-live="polite"
          className="fixed inset-x-4 bottom-40 z-[60] mx-auto flex max-w-md items-center gap-3 rounded-2xl border-s-4 border-sky-400 bg-[color:var(--theme-surface-muted)] px-4 py-3 text-white shadow-xl"
        >
          <RefreshCw className="h-5 w-5 shrink-0 text-sky-300" aria-hidden="true" />
          <span className="flex-1 text-sm font-medium">
            {ar ? 'يتوفر تحديث جديد للتطبيق.' : 'A new version of the app is available.'}
          </span>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="rounded-xl bg-sky-500 px-3 py-1.5 text-sm font-bold text-white"
          >
            {ar ? 'تحديث' : 'Reload'}
          </button>
        </div>
      )}
    </>
  );
};

export default AppStatusBanners;
