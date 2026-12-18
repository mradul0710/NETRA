import type { ReactNode } from 'react';
import { Inbox } from 'lucide-react';

export function EmptyState({
  title,
  description,
  action,
  icon,
}: {
  title: string;
  description: string;
  action?: ReactNode;
  icon?: ReactNode;
}) {
  return (
    <div
      style={{
        padding: '36px 20px',
        textAlign: 'center',
        border: '1px dashed var(--border-default)',
        borderRadius: 'var(--radius-md)',
        background: 'var(--bg-surface)',
      }}
    >
      <div style={{ color: 'var(--text-muted)', marginBottom: 10 }}>
        {icon ?? <Inbox size={28} />}
      </div>
      <div style={{ fontWeight: 600, fontSize: '0.95rem' }}>{title}</div>
      <p style={{ color: 'var(--text-secondary)', fontSize: '0.82rem', marginTop: 4, maxWidth: 440, marginInline: 'auto' }}>
        {description}
      </p>
      {action && <div style={{ marginTop: 14 }}>{action}</div>}
    </div>
  );
}
