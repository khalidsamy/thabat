import React from 'react';
import i18n from '../i18n';

const CHUNK_RE = /dynamically imported module|Loading chunk|Importing a module script failed|error loading dynamically/i;
const RELOAD_FLAG = 'thabat:chunk-reload';

/**
 * Catches render errors below it and shows a recoverable screen instead of a
 * blank page. A failed lazy-route chunk (usually a stale tab after a deploy)
 * triggers one automatic reload before the screen is shown.
 *
 * `silent` renders nothing on failure (used around the floating assistant so a
 * crash there never takes the page down or covers it).
 */
class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error) {
    if (CHUNK_RE.test(String(error?.message || error))) {
      try {
        if (!sessionStorage.getItem(RELOAD_FLAG)) {
          sessionStorage.setItem(RELOAD_FLAG, '1');
          window.location.reload();
        }
      } catch {
        /* storage unavailable: fall through to the manual screen */
      }
    }
    // eslint-disable-next-line no-console
    console.error('[ErrorBoundary]', error);
  }

  render() {
    if (!this.state.error) return this.props.children;
    if (this.props.silent) return null;

    const ar = (i18n.language || 'ar').startsWith('ar');
    return (
      <div
        role="alert"
        dir={ar ? 'rtl' : 'ltr'}
        className="min-h-dvh flex flex-col items-center justify-center gap-4 bg-background px-6 text-center"
      >
        <img src="/ThabatLogo.png" alt="Thabat" className="h-16 w-16 rounded-2xl object-contain" />
        <h1 className="text-xl font-bold text-foreground">
          {ar ? 'حدث خطأ غير متوقع' : 'Something went wrong'}
        </h1>
        <p className="max-w-sm text-sm text-muted-foreground">
          {ar ? 'تقدمك محفوظ. أعد تحميل الصفحة للمتابعة.' : 'Your progress is saved. Reload the page to continue.'}
        </p>
        <button
          type="button"
          onClick={() => {
            try { sessionStorage.removeItem(RELOAD_FLAG); } catch { /* ignore */ }
            window.location.reload();
          }}
          className="rounded-xl bg-primary px-6 py-3 text-sm font-bold text-white"
        >
          {ar ? 'إعادة التحميل' : 'Reload'}
        </button>
      </div>
    );
  }
}

export default ErrorBoundary;
