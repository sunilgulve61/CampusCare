import React from 'react';
import { CheckCircle2, Info, AlertTriangle, X } from 'lucide-react';
import { useCampusCare } from '../context/CampusCareContext';

export const ToastStack: React.FC = () => {
  const { toasts, dismissToast } = useCampusCare();

  if (toasts.length === 0) return null;

  return (
    <div
      className="fixed bottom-5 right-5 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none no-print"
      aria-live="polite"
    >
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className="pointer-events-auto flex items-start gap-2.5 rounded-xl border border-[#d4daf0] dark:border-slate-700 bg-white dark:bg-slate-900 shadow-lg px-4 py-3 text-sm text-[#0b1c30] dark:text-slate-100"
        >
          {toast.tone === 'success' && (
            <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
          )}
          {toast.tone === 'info' && (
            <Info className="w-4 h-4 text-[#0051d5] dark:text-blue-400 shrink-0 mt-0.5" />
          )}
          {toast.tone === 'warning' && (
            <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
          )}
          <span className="flex-1 leading-snug">{toast.text}</span>
          <button
            type="button"
            onClick={() => dismissToast(toast.id)}
            aria-label="Dismiss notification"
            className="text-[#74777f] hover:text-[#0b1c30] dark:hover:text-white transition-colors"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      ))}
    </div>
  );
};
