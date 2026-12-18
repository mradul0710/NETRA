import type { ReactNode } from 'react';
import { TrendingUp, TrendingDown } from 'lucide-react';
import { Card } from './Card';

interface KpiCardProps {
  label: string;
  value: string | number;
  statusLabel: string;
  tone: 'gold' | 'cyan' | 'success' | 'warning' | 'critical';
  icon: ReactNode;
  trend?: string;
  trendPositive?: boolean;
  tooltip: string;
  onClick?: () => void;
}

const TONE_COLORS: Record<KpiCardProps['tone'], string> = {
  gold: 'var(--accent-gold)',
  cyan: 'var(--accent-cyan)',
  success: 'var(--status-success)',
  warning: 'var(--status-warning)',
  critical: 'var(--status-critical)',
};

export function KpiCard({
  label,
  value,
  statusLabel,
  tone,
  icon,
  trend,
  trendPositive,
  tooltip,
  onClick,
}: KpiCardProps) {
  const accent = TONE_COLORS[tone];

  return (
    <Card onClick={onClick} className="kpi-card">
      <div title={tooltip} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
          <span style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', fontWeight: 500 }}>
            {label}
          </span>
          <span
            style={{
              width: 34,
              height: 34,
              borderRadius: '9px',
              display: 'grid',
              placeItems: 'center',
              background: 'var(--bg-elevated)',
              border: '1px solid var(--border-subtle)',
              color: accent,
            }}
          >
            {icon}
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 8 }}>
          <span
            className="mono"
            style={{
              fontSize: '1.65rem',
              fontWeight: 700,
              letterSpacing: '-0.03em',
              color: 'var(--text-primary)',
            }}
          >
            {value}
          </span>
          {trend && (
            <span
              className="mono"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4,
                fontSize: '0.72rem',
                color: trendPositive ? 'var(--status-success)' : 'var(--status-warning)',
              }}
            >
              {trendPositive ? <TrendingUp size={13} /> : <TrendingDown size={13} />}
              {trend}
            </span>
          )}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '0.74rem' }}>
          <span style={{ color: accent, fontWeight: 600 }}>{statusLabel}</span>
          {onClick && <span style={{ color: 'var(--text-muted)' }}>Inspect →</span>}
        </div>
      </div>
    </Card>
  );
}
