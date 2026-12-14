import { useEffect, useState } from 'react';
import { BellRing, X } from 'lucide-react';

/**
 * A reminder that fell while the app was closed, shown where the person is
 * already looking instead of as a system notification for something an hour old.
 *
 * The reminder engine is not a React component, so it announces the reminder on
 * the window and this renders it. Same pattern as the offline and update
 * banners: Tailwind utilities only, nothing hand-written.
 */
const ReminderCatchUp = () => {
  const [message, setMessage] = useState(null);

  useEffect(() => {
    const onReminder = (event) => {
      setMessage({ title: event.detail?.title || '', body: event.detail?.body || '' });
    };
    window.addEventListener('thabat:reminder-catchup', onReminder);
    return () => window.removeEventListener('thabat:reminder-catchup', onReminder);
  }, []);

  useEffect(() => {
    if (!message) return undefined;
    const timer = setTimeout(() => setMessage(null), 60000);
    return () => clearTimeout(timer);
  }, [message]);

  if (!message) return null;

  return (
    <div
      id="thabat-reminder-catchup"
      role="status"
      aria-live="polite"
      className="fixed inset-x-3 bottom-24 z-[55] mx-auto flex max-w-lg items-start gap-3 rounded-2xl border border-[color:var(--theme-border-strong)] bg-[color:var(--theme-surface-raised)] px-4 py-3 shadow-xl"
    >
      <BellRing className="mt-0.5 h-5 w-5 shrink-0 text-[color:var(--theme-accent)]" aria-hidden="true" />
      <div className="min-w-0 flex-1">
        <p className="text-sm font-bold text-foreground">{message.title}</p>
        <p className="mt-0.5 text-xs leading-relaxed text-[color:var(--theme-text-soft)]">{message.body}</p>
      </div>
      <button
        type="button"
        onClick={() => setMessage(null)}
        className="shrink-0 rounded-lg p-1 text-[color:var(--theme-text-muted)] transition-colors hover:text-foreground"
      >
        <X className="h-4 w-4" aria-hidden="true" />
        <span className="sr-only">{'\u0625\u063a\u0644\u0627\u0642'}</span>
      </button>
    </div>
  );
};

export default ReminderCatchUp;
