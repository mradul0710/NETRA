import type { ReactNode } from 'react';
import type {
  AlertStatus,
  DeviceConnectionStatus,
  SecurityHealthStatus,
  Severity,
} from '@/types/netra';
import { SEVERITY_LABELS } from '@/utils/format';
import './ui.css';

type Tone = 'success' | 'warning' | 'critical' | 'info' | 'gold' | 'neutral';

export function Badge({
  tone = 'neutral',
  dot = false,
  children,
}: {
  tone?: Tone;
  dot?: boolean;
  children: ReactNode;
}) {
  return (
    <span className={`netra-badge tone-${tone}`}>
      {dot && <span className="netra-dot" aria-hidden="true" />}
      {children}
    </span>
  );
}

export function SeverityBadge({ severity }: { severity: Severity }) {
  const toneMap: Record<Severity, Tone> = {
    critical: 'critical',
    high: 'warning',
    medium: 'gold',
    low: 'info',
    info: 'neutral',
  };
  return (
    <Badge tone={toneMap[severity]} dot>
      {SEVERITY_LABELS[severity]}
    </Badge>
  );
}

export function DeviceStatusBadge({ status }: { status: DeviceConnectionStatus }) {
  const tone: Tone =
    status === 'online' ? 'success' : status === 'degraded' ? 'warning' : 'neutral';
  return (
    <Badge tone={tone} dot>
      {status.toUpperCase()}
    </Badge>
  );
}

export function HealthBadge({ health }: { health: SecurityHealthStatus }) {
  const toneMap: Record<SecurityHealthStatus, Tone> = {
    healthy: 'success',
    warning: 'warning',
    critical: 'critical',
    offline: 'neutral',
  };
  return <Badge tone={toneMap[health]}>{health.toUpperCase()}</Badge>;
}

export function AlertStatusBadge({ status }: { status: AlertStatus }) {
  const toneMap: Record<AlertStatus, Tone> = {
    New: 'critical',
    Investigating: 'gold',
    Resolved: 'success',
    'False Positive': 'neutral',
  };
  return <Badge tone={toneMap[status]}>{status}</Badge>;
}
