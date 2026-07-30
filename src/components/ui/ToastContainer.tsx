import { useEffect } from 'react';
import { CheckCircle2, Info, X, XCircle } from 'lucide-react';
import { useUiStore } from '../../stores/uiStore';
import type { Toast } from '../../stores/uiStore';

const TOAST_LIFETIME_MS = 4000;

function ToastIcon({ tone }: { tone: Toast['tone'] }) {
  if (tone === 'success') return <CheckCircle2 size={16} />;
  if (tone === 'error') return <XCircle size={16} />;
  return <Info size={16} />;
}

function ToastRow({ toast }: { toast: Toast }) {
  const dismissToast = useUiStore((state) => state.dismissToast);

  useEffect(() => {
    const timer = window.setTimeout(() => dismissToast(toast.id), TOAST_LIFETIME_MS);
    return () => window.clearTimeout(timer);
  }, [toast.id, dismissToast]);

  return (
    <div className={`toast toast-${toast.tone}`} role="status">
      <ToastIcon tone={toast.tone} />
      <span>{toast.message}</span>
      <button type="button" aria-label="Dismiss" onClick={() => dismissToast(toast.id)}>
        <X size={14} />
      </button>
    </div>
  );
}

export function ToastContainer() {
  const toasts = useUiStore((state) => state.toasts);
  if (toasts.length === 0) return null;

  return (
    <div className="toast-stack" role="region" aria-label="Notifications">
      {toasts.map((toast) => (
        <ToastRow key={toast.id} toast={toast} />
      ))}
    </div>
  );
}
