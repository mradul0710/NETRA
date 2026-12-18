import type {
  AlertStatus,
  EndpointDevice,
  NetraNotification,
  NetworkMetricPoint,
  SecurityAlert,
  SecurityEventLog,
} from '@/types/netra';

export interface ApiHealthResponse {
  status: 'ok' | 'degraded';
  service: string;
  version: string;
  database: string;
  mode: string;
  timestamp: string;
}

export class NetraApiError extends Error {
  statusCode?: number;
  constructor(message: string, statusCode?: number) {
    super(message);
    this.name = 'NetraApiError';
    this.statusCode = statusCode;
  }
}

async function fetchJson<T>(url: string, init?: RequestInit, timeoutMs = 4500): Promise<T> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, {
      ...init,
      headers: {
        'Content-Type': 'application/json',
        ...(init?.headers ?? {}),
      },
      signal: controller.signal,
    });
    if (!response.ok) {
      throw new NetraApiError(`HTTP ${response.status}: ${response.statusText}`, response.status);
    }
    return (await response.json()) as T;
  } catch (err) {
    if (err instanceof NetraApiError) throw err;
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new NetraApiError('Request timed out while contacting NETRA FastAPI backend.');
    }
    throw new NetraApiError(
      err instanceof Error ? err.message : 'Unable to reach NETRA backend server.',
    );
  } finally {
    window.clearTimeout(timer);
  }
}

export const netraApiClient = {
  checkHealth(apiBaseUrl: string): Promise<ApiHealthResponse> {
    const cleanBase = apiBaseUrl.replace(/\/+$/, '');
    return fetchJson<ApiHealthResponse>(`${cleanBase}/health`);
  },

  fetchDevices(apiBaseUrl: string): Promise<{ items: EndpointDevice[]; total: number }> {
    const cleanBase = apiBaseUrl.replace(/\/+$/, '');
    return fetchJson<{ items: EndpointDevice[]; total: number }>(`${cleanBase}/devices?limit=100`);
  },

  fetchAlerts(apiBaseUrl: string): Promise<{ items: SecurityAlert[]; total: number }> {
    const cleanBase = apiBaseUrl.replace(/\/+$/, '');
    return fetchJson<{ items: SecurityAlert[]; total: number }>(`${cleanBase}/alerts?limit=100`);
  },

  fetchEvents(apiBaseUrl: string): Promise<{ items: SecurityEventLog[]; total: number }> {
    const cleanBase = apiBaseUrl.replace(/\/+$/, '');
    return fetchJson<{ items: SecurityEventLog[]; total: number }>(`${cleanBase}/events?limit=100`);
  },

  fetchNetworkMetrics(apiBaseUrl: string): Promise<{ items: NetworkMetricPoint[] }> {
    const cleanBase = apiBaseUrl.replace(/\/+$/, '');
    return fetchJson<{ items: NetworkMetricPoint[] }>(`${cleanBase}/network/metrics`);
  },

  fetchNotifications(apiBaseUrl: string): Promise<{ items: NetraNotification[] }> {
    const cleanBase = apiBaseUrl.replace(/\/+$/, '');
    return fetchJson<{ items: NetraNotification[] }>(`${cleanBase}/notifications`);
  },

  updateAlertStatus(
    apiBaseUrl: string,
    alertId: string,
    status: AlertStatus,
    actor: string,
  ): Promise<SecurityAlert> {
    const cleanBase = apiBaseUrl.replace(/\/+$/, '');
    return fetchJson<SecurityAlert>(`${cleanBase}/alerts/${encodeURIComponent(alertId)}/status`, {
      method: 'POST',
      body: JSON.stringify({ status, actor }),
    });
  },

  addAlertNote(
    apiBaseUrl: string,
    alertId: string,
    author: string,
    content: string,
  ): Promise<SecurityAlert> {
    const cleanBase = apiBaseUrl.replace(/\/+$/, '');
    return fetchJson<SecurityAlert>(`${cleanBase}/alerts/${encodeURIComponent(alertId)}/notes`, {
      method: 'POST',
      body: JSON.stringify({ author, content }),
    });
  },
};
