import React from 'react';
import { CheckCircle2, AlertCircle, Info, AlertTriangle, X } from 'lucide-react';
import type { ToastItem, ToastType } from '../services/notifications/toastManager';

export type { ToastItem, ToastType };

interface ToastContainerProps {
  toasts: ToastItem[];
  onDismiss: (id: string) => void;
}

const TOAST_STYLES: Record<
  ToastType,
  {
    card: string;
    iconWrap: string;
    icon: React.ReactNode;
    closeBtn: string;
    role: 'status' | 'alert';
  }
> = {
  success: {
    card: 'bg-[#ECFDF5] border-[#16A34A] text-[#14532D]',
    iconWrap: 'text-[#16A34A]',
    icon: <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />,
    closeBtn: 'text-[#166534] hover:bg-[#DCFCE7] active:bg-[#BBF7D0] focus-visible:outline-[#16A34A]',
    role: 'status',
  },
  error: {
    card: 'bg-[#FEF2F2] border-[#DC2626] text-[#7F1D1D]',
    iconWrap: 'text-[#DC2626]',
    icon: <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />,
    closeBtn: 'text-[#991B1B] hover:bg-[#FEE2E2] active:bg-[#FECACA] focus-visible:outline-[#DC2626]',
    role: 'alert',
  },
  info: {
    card: 'bg-[#F1F5F9] border-[#0F2342] text-[#0B0F17]',
    iconWrap: 'text-[#0F2342]',
    icon: <Info className="w-4 h-4 shrink-0" aria-hidden="true" />,
    closeBtn: 'text-[#0F2342] hover:bg-[#E2E8F0] active:bg-[#CBD5E1] focus-visible:outline-[#0F2342]',
    role: 'status',
  },
  warning: {
    card: 'bg-[#FFFBEB] border-[#D97706] text-[#78350F]',
    iconWrap: 'text-[#D97706]',
    icon: <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />,
    closeBtn: 'text-[#78350F] hover:bg-[#FEF3C7] active:bg-[#FDE68A] focus-visible:outline-[#D97706]',
    role: 'alert',
  },
};

export const ToastContainer: React.FC<ToastContainerProps> = ({ toasts, onDismiss }) => {
  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      aria-atomic="false"
      className="alvina-toast-stack fixed bottom-4 left-4 right-4 sm:bottom-5 sm:right-5 sm:left-auto z-[80] flex flex-col items-center sm:items-end gap-2.5 pointer-events-none max-w-full"
    >
      {toasts.map((toast) => {
        const style = TOAST_STYLES[toast.type] || TOAST_STYLES.info;
        return (
          <div
            key={toast.id}
            role={style.role}
            data-toast-type={toast.type}
            className={`alvina-toast-card pointer-events-auto w-full sm:w-auto sm:min-w-[300px] sm:max-w-[400px] flex items-center gap-3 px-3.5 py-2.5 rounded-xl border ${style.card} shadow-sm transition-all duration-150 ease-out`}
          >
            <span className={`flex items-center justify-center shrink-0 ${style.iconWrap}`}>
              {style.icon}
            </span>
            <span className="flex-1 text-xs sm:text-[13px] font-semibold leading-snug break-words">
              {toast.text}
            </span>
            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              aria-label="Close notification"
              className={`shrink-0 p-1.5 rounded-lg transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-1 ${style.closeBtn}`}
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        );
      })}
    </div>
  );
};
