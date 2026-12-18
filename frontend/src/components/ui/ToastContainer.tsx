import { X, CheckCircle2, AlertTriangle, Info, ShieldAlert } from 'lucide-react';
import { useNetraStore } from '@/stores/useNetraStore';
import './ui.css';

export function ToastContainer() {
  const toasts = useNetraStore((s) => s.toasts);
  const dismissToast = useNetraStore((s) => s.dismissToast);

  if (toasts.length === 0) return null;

  return (
    <div className="netra-toast-stack" aria-live="polite">
      {toasts.map((toast) => {
        const iconColor =
          toast.tone === 'success'
            ? 'var(--status-success)'
            : toast.tone === 'warning'
              ? 'var(--status-warning)'
              : toast.tone === 'critical'
                ? 'var(--status-critical)'
                : 'var(--accent-cyan)';

        const Icon =
          toast.tone === 'success'
            ? CheckCircle2
            : toast.tone === 'warning'
              ? AlertTriangle
              : toast.tone === 'critical'
                ? ShieldAlert
                : Info;

        return (
          <div key={toast.id} className="netra-toast" role="status">
            <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
              <Icon size={18} color={iconColor} style={{ flexShrink: 0, marginTop: 2 }} />
              <div>
                <div style={{ fontSize: '0.84rem', fontWeight: 600 }}>{toast.title}</div>
                {toast.description && (
                  <div style={{ fontSize: '0.76rem', color: 'var(--text-secondary)', marginTop: 2 }}>
                    {toast.description}
                  </div>
                )}
              </div>
            </div>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              aria-label="Dismiss notification"
              style={{
                background: 'transparent',
                border: 'none',
                color: 'var(--text-muted)',
                padding: 2,
              }}
            >
              <X size={14} />
            </button>
          </div>
        );
      })}
    </div>
  );
}
