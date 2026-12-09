import React, { useEffect } from 'react';
import { X, CheckCircle, AlertCircle, Info } from 'lucide-react';
import { useToast } from '../context/ToastContext';
import { useFloatingActionStack } from '../context/FloatingActionContext';
import { useTr } from '../i18n/tr';

const ToastItem = ({ toast, removeToast }) => {
  const tr = useTr();
  let bgColor = '';
  let icon = null;

  if (toast.type === 'success') {
    bgColor = 'bg-slate-900 border-emerald-400 text-white';
    icon = <CheckCircle className="h-5 w-5 text-emerald-400 me-3" />;
  } else if (toast.type === 'error') {
    bgColor = 'bg-slate-900 border-rose-400 text-white';
    icon = <AlertCircle className="h-5 w-5 text-rose-400 me-3" />;
  } else {
    bgColor = 'bg-slate-900 border-sky-400 text-white';
    icon = <Info className="h-5 w-5 text-sky-400 me-3" />;
  }

  return (
    <div
      className={`flex items-center p-4 border-s-4 rounded-md w-full shadow-lg pointer-events-auto transform transition-all duration-300 ease-in-out hover:shadow-xl backdrop-blur-md ${bgColor}`}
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
        <p className="text-sm font-semibold tracking-tight">{toast.message}</p>
      </div>
      
      <button
        type="button"
        aria-label={tr('Close', 'إغلاق')}
        onClick={() => removeToast(toast.id)}
        className="flex-shrink-0 text-slate-300 hover:text-white transition-colors focus:outline-none p-1 rounded-full hover:bg-white/10"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );
};

const Toast = () => {
  const { toasts, removeToast } = useToast();
  const { registerElement, unregisterElement } = useFloatingActionStack();

  const content = (
    <div className="flex flex-col space-y-3 pointer-events-none w-full max-w-sm">
      {toasts.map((toast) => (
        <ToastItem key={toast.id} toast={toast} removeToast={removeToast} />
      ))}
    </div>
  );

  useEffect(() => {
    if (toasts.length > 0) {
      registerElement('bottomCenter', 'global-toasts', content);
    } else {
      unregisterElement('bottomCenter', 'global-toasts');
    }
    return () => unregisterElement('bottomCenter', 'global-toasts');
  }, [toasts, registerElement, unregisterElement, content]);

  return null;
};

export default Toast;
