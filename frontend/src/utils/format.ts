import { format, parseISO } from 'date-fns';
import type { NetraSettings, Severity } from '@/types/netra';

export const SEVERITY_ORDER: Record<Severity, number> = {
  critical: 0,
  high: 1,
  medium: 2,
  low: 3,
  info: 4,
};

export const SEVERITY_LABELS: Record<Severity, string> = {
  critical: 'Critical',
  high: 'High',
  medium: 'Medium',
  low: 'Low',
  info: 'Informational',
};

export function formatTimestamp(
  iso: string,
  pattern: NetraSettings['dateFormat'] = 'YYYY-MM-DD HH:mm',
): string {
  try {
    const date = parseISO(iso);
    if (Number.isNaN(date.getTime())) return iso;
    switch (pattern) {
      case 'DD MMM YYYY, HH:mm':
        return format(date, 'dd MMM yyyy, HH:mm:ss');
      case 'MM/DD/YYYY hh:mm a':
        return format(date, 'MM/dd/yyyy hh:mm a');
      case 'YYYY-MM-DD HH:mm':
      default:
        return format(date, 'yyyy-MM-dd HH:mm:ss');
    }
  } catch {
    return iso;
  }
}

export function formatShortTime(iso: string): string {
  try {
    const d = parseISO(iso);
    return Number.isNaN(d.getTime()) ? iso : format(d, 'HH:mm:ss');
  } catch {
    return iso;
  }
}

export function formatMbps(value: number): string {
  if (value >= 1000) {
    return `${(value / 1000).toFixed(2)} Gbps`;
  }
  return `${value.toFixed(1)} Mbps`;
}

export function formatDurationMinutes(minutes: number | null): string {
  if (minutes === null) return 'Metadata only';
  if (minutes < 60) return `${minutes}m`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${h}h ${m}m`;
}
