import React, { useEffect } from 'react';
import { X, CheckCircle, AlertCircle, Info } from 'lucide-react';
import { useToast } from '../context/ToastContext';
import { useTr } from '../i18n/tr';

const ToastItem = ({ toast, removeToast }) => {
  const tr = useTr();
  let bgColor = '';
  let icon = null;

  if (toast.type === 'success') {
    bgColor = 'bg-[color:var(--theme-surface-raised)] border-[color:var(--theme-accent)] text-foreground';
    icon = <CheckCircle className="h-5 w-5 text-[color:var(--theme-accent)] me-3 shrink-0" />;
  } else if (toast.type === 'error') {
    bgColor = 'bg-[color:var(--theme-surface-raised)] border-rose-500 text-foreground';
    icon = <AlertCircle className="h-5 w-5 text-rose-500 me-3 shrink-0" />;
  } else {
    bgColor = 'bg-[color:var(--theme-surface-raised)] border-sky-500 text-foreground';
    icon = <Info className="h-5 w-5 text-sky-500 me-3 shrink-0" />;
  }

  return (
    <div
      className={`flex items-center gap-2 rounded-xl border border-s-[3px] px-3 py-2.5 w-full shadow-[var(--theme-shadow-soft)] pointer-events-auto ${bgColor}`}
      style={{ 
        animation: 'toastRise 0.4s cubic-bezier(0.16, 1, 0.3, 1) forwards' 
      }}
    >
      <style>{`
        @keyframes toastRise {
          from { transform: translateY(16px); opacity: 0; }
          to { transform: translateX(0); opacity: 1; }
        }
      `}</style>
      
      {icon}
      
      <div className="flex-1 me-4">
        <p className="text-sm font-medium">{toast.message}</p>
      </div>
      
      <button
        type="button"
        aria-label={tr('Close', 'إغلاق')}
        onClick={() => removeToast(toast.id)}
        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[color:var(--theme-text-muted)] hover:bg-[color:var(--theme-surface-muted)]"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );
};

const Toast = () => {
  const { toasts, removeToast } = useToast();

  if (toasts.length === 0) return null;

  // Sits above the docked tab bar so it never covers navigation or the player.
  return (
    <div
      className="pointer-events-none fixed inset-x-3 z-[var(--z-toast)] flex flex-col items-center gap-2 md:inset-x-auto md:bottom-6 md:left-1/2 md:-translate-x-1/2"
      style={{ bottom: 'calc(var(--tabbar-height) + env(safe-area-inset-bottom) + 0.75rem)' }}
      role="status"
      aria-live="polite"
    >
      {toasts.map((toast) => (
        <div key={toast.id} className="pointer-events-auto w-full max-w-sm">
          <ToastItem toast={toast} removeToast={removeToast} />
        </div>
      ))}
    </div>
  );
};

export default Toast;
