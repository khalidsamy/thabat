import React, { useEffect, useState } from 'react';

const WAKE_HINT_DELAY = 8000;

/**
 * Full-screen loading splash. Shown while auth bootstraps and while a lazily
 * loaded route chunk is fetched, so there is never a blank screen.
 *
 * The backend runs on a free tier that sleeps when idle, so the first request
 * after a quiet spell can take a while. After eight seconds the splash says so
 * instead of spinning in silence.
 */
const Splash = () => {
  const [slow, setSlow] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setSlow(true), WAKE_HINT_DELAY);
    return () => clearTimeout(timer);
  }, []);

  let ar = true;
  try {
    ar = (localStorage.getItem('thabat_lang') || 'ar').toLowerCase().startsWith('ar');
  } catch {
    /* storage blocked: keep Arabic */
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className="min-h-dvh flex flex-col items-center justify-center gap-5 bg-background"
    >
      <img src="/ThabatLogo.png" alt="Thabat" className="h-20 w-20 rounded-2xl object-contain" />
      <svg className="animate-spin h-7 w-7 text-primary" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" aria-hidden="true">
        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
      </svg>
      {slow && (
        <p className="max-w-xs px-6 text-center text-xs font-bold text-[var(--theme-text-muted)]">
          {ar
            ? 'الخادم يستيقظ الآن، قد يستغرق التحميل دقيقة في أول مرة. لا تغلق الصفحة.'
            : 'The server is waking up. The first load can take a minute. Please keep this page open.'}
        </p>
      )}
    </div>
  );
};

export default Splash;
