import React from 'react';

/**
 * Full-screen loading splash. Shown while auth bootstraps and while a lazily
 * loaded route chunk is fetched, so there is never a blank screen.
 */
const Splash = () => (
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
  </div>
);

export default Splash;
