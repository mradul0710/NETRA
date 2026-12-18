import { create } from 'zustand';
import { generateDemoDataset } from '@/data/demoGenerator';
import { netraApiClient } from '@/services/apiClient';
import { NetraWebSocketClient, type WsMonitoringEnvelope } from '@/services/wsClient';
import { getSessionLabPhoto, setSessionLabPhoto } from '@/utils/labPhoto';
import type {
  AlertStatus,
  ApplicationActivityRecord,
  AuthUser,
  BackendConnectionState,
  DataSourceMode,
  EndpointDevice,
  InfrastructureServiceHealth,
  IntegrationModuleStatus,
  MonitoringState,
  NetraNotification,
  NetraSettings,
  NetworkMetricPoint,
  ProtocolMetric,
  SecurityAlert,
  SecurityEventLog,
  Severity,
  ThreatIndicator,
  UserRole,
  WebsiteActivityRecord,
} from '@/types/netra';

const STORAGE_KEYS = {
  settings: 'netra_settings_v1',
  alerts: 'netra_demo_alerts_v1',
  notifications: 'netra_demo_notifications_v1',
  auth: 'netra_demo_auth_v1',
  recentSearches: 'netra_recent_searches_v1',
} as const;

export const DEFAULT_SETTINGS: NetraSettings = {
  labName: 'Central Computer Laboratory',
  organization: 'Institutional Security Operations',
  timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
  dateFormat: 'YYYY-MM-DD HH:mm',
  dashboardRefreshSec: 5,
  simulationIntervalMs: 3000,
  simulationSpeed: 1,
  autoRefresh: true,
  maxLiveEvents: 120,
  theme: 'dark',
  density: 'comfortable',
  sidebarCollapsed: false,
  showChartAnimations: true,
  apiBaseUrl: import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api/v1',
  wsUrl: import.meta.env.VITE_WS_URL || 'ws://localhost:8000/ws/monitoring',
  preferredDataMode: 'demo',
  alertMinSeverity: 'info',
  soundNotifications: false,
  desktopNotifications: false,
  adminDisplayName: 'Mradul Sharma',
  adminEmail: 'mradul0710@netra.local',
};

export interface ToastItem {
  id: string;
  title: string;
  description?: string;
  tone: 'info' | 'success' | 'warning' | 'critical';
}

function loadJsonStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function saveJsonStorage(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota issues
  }
}

const initialDemo = generateDemoDataset();
const initialSettings: NetraSettings = {
  ...DEFAULT_SETTINGS,
  ...loadJsonStorage<Partial<NetraSettings>>(STORAGE_KEYS.settings, {}),
};

const initialAlerts = loadJsonStorage<SecurityAlert[]>(STORAGE_KEYS.alerts, initialDemo.alerts);
const initialNotifications = loadJsonStorage<NetraNotification[]>(
  STORAGE_KEYS.notifications,
  initialDemo.notifications,
);
const initialAuth = loadJsonStorage<AuthUser | null>(STORAGE_KEYS.auth, {
  id: 'USR-DEMO-01',
  username: 'mradul0710',
  displayName: initialSettings.adminDisplayName,
  email: initialSettings.adminEmail,
  role: 'Super Administrator',
  authMode: 'demo-local',
});

let wsInstance: NetraWebSocketClient | null = null;

interface NetraState {
  // Mode & Health
  dataMode: DataSourceMode;
  backendConnection: BackendConnectionState;
  monitoringState: MonitoringState;
  backendError: string | null;
  lastBackendCheck: string | null;
  wsStatus: 'disconnected' | 'connecting' | 'connected' | 'error';
  wsStatusDetail: string | null;

  // Simulation
  simulationRunning: boolean;
  simulationTickCount: number;

  // Core Data
  devices: EndpointDevice[];
  metrics: NetworkMetricPoint[];
  protocols: ProtocolMetric[];
  alerts: SecurityAlert[];
  events: SecurityEventLog[];
  applications: ApplicationActivityRecord[];
  websites: WebsiteActivityRecord[];
  threatIndicators: ThreatIndicator[];
  notifications: NetraNotification[];
  integrations: IntegrationModuleStatus[];
  infrastructureHealth: InfrastructureServiceHealth[];

  // UI & Preferences
  settings: NetraSettings;
  user: AuthUser | null;
  sessionLabPhoto: string | null;
  recentSearches: string[];
  toasts: ToastItem[];
  mobileNavOpen: boolean;
  notificationDrawerOpen: boolean;
  searchOverlayOpen: boolean;

  // Actions
  setMobileNavOpen: (open: boolean) => void;
  setNotificationDrawerOpen: (open: boolean) => void;
  setSearchOverlayOpen: (open: boolean) => void;
  addToast: (toast: Omit<ToastItem, 'id'>) => void;
  dismissToast: (id: string) => void;
  addRecentSearch: (term: string) => void;
  clearRecentSearches: () => void;

  // Simulation Actions
  startSimulation: () => void;
  pauseSimulation: () => void;
  resumeSimulation: () => void;
  stopSimulation: () => void;
  tickSimulation: () => void;
  resetDemoData: () => void;

  // Alert Actions
  updateAlertStatus: (alertId: string, status: AlertStatus) => Promise<void>;
  assignAlertAnalyst: (alertId: string, analyst: string) => void;
  addAlertNote: (alertId: string, content: string) => Promise<void>;

  // Device Actions
  assignDeviceLocation: (deviceId: string, row: EndpointDevice['labPosition']['row'], seat: number) => void;

  // Notification Actions
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  clearNotifications: () => void;

  // Settings & Lab Photo
  updateSettings: (patch: Partial<NetraSettings>) => void;
  restoreDefaultSettings: () => void;
  clearLocalPreferences: () => void;
  setLabPhotoPreview: (dataUrl: string | null) => void;

  // Backend & WS Connectivity
  setDataMode: (mode: DataSourceMode) => Promise<void>;
  checkBackendHealth: () => Promise<boolean>;
  connectWebSocket: () => void;
  disconnectWebSocket: () => void;

  // Auth Actions
  loginDemoUser: (displayName: string, role: UserRole) => void;
  logoutUser: () => void;
}

function buildInfraHealth(
  mode: DataSourceMode,
  backendState: BackendConnectionState,
  simRunning: boolean,
  error: string | null,
): InfrastructureServiceHealth[] {
  const now = new Date().toISOString();
  if (mode === 'demo') {
    return [
      {
        id: 'api',
        name: 'FastAPI Backend',
        status: backendState === 'API_CONNECTED' ? 'operational' : 'demo',
        latencyMs: backendState === 'API_CONNECTED' ? 14 : null,
        details:
          backendState === 'API_CONNECTED'
            ? 'Reachable (Demo Mode active)'
            : 'Demo Mode active — live API not selected',
        lastChecked: now,
      },
      {
        id: 'db',
        name: 'PostgreSQL / SQLite Store',
        status: 'demo',
        latencyMs: null,
        details: 'Using browser localStorage + deterministic demo store',
        lastChecked: now,
      },
      {
        id: 'monitor',
        name: 'Simulation Telemetry Engine',
        status: simRunning ? 'operational' : 'degraded',
        latencyMs: 2,
        details: simRunning ? 'Streaming controlled demo telemetry' : 'Demo simulation paused',
        lastChecked: now,
      },
      {
        id: 'endpoint',
        name: 'Endpoint Collector (Wazuh/Agent)',
        status: 'demo',
        latencyMs: null,
        details: '50 simulated workstation telemetry profiles',
        lastChecked: now,
      },
      {
        id: 'network',
        name: 'Network Collector (Suricata SPAN)',
        status: 'demo',
        latencyMs: null,
        details: 'Simulated lab VLAN flow counters',
        lastChecked: now,
      },
    ];
  }

  const connected = backendState === 'API_CONNECTED';
  return [
    {
      id: 'api',
      name: 'FastAPI Backend',
      status: connected ? 'operational' : 'offline',
      latencyMs: connected ? 18 : null,
      details: connected ? 'REST API responding' : error || 'API unreachable',
      lastChecked: now,
    },
    {
      id: 'db',
      name: 'Backend Database',
      status: connected ? 'operational' : 'offline',
      latencyMs: connected ? 6 : null,
      details: connected ? 'Connected via SQLAlchemy' : 'Waiting for API connection',
      lastChecked: now,
    },
    {
      id: 'monitor',
      name: 'WebSocket Stream',
      status: connected ? 'operational' : 'offline',
      latencyMs: null,
      details: mode === 'ws' ? 'Live WebSocket telemetry channel' : 'Polling REST endpoints',
      lastChecked: now,
    },
    {
      id: 'endpoint',
      name: 'Endpoint Collector',
      status: 'offline',
      latencyMs: null,
      details: 'Awaiting authorized agent registration',
      lastChecked: now,
    },
    {
      id: 'network',
      name: 'Network Collector',
      status: 'offline',
      latencyMs: null,
      details: 'Awaiting Suricata EVE pipeline',
      lastChecked: now,
    },
  ];
}

export const useNetraStore = create<NetraState>((set, get) => ({
  dataMode: 'demo',
  backendConnection: 'DEMO_MODE',
  monitoringState: 'MONITORING_ACTIVE',
  backendError: null,
  lastBackendCheck: null,
  wsStatus: 'disconnected',
  wsStatusDetail: null,

  simulationRunning: true,
  simulationTickCount: 0,

  devices: initialDemo.devices,
  metrics: initialDemo.metrics,
  protocols: initialDemo.protocols,
  alerts: initialAlerts,
  events: initialDemo.events,
  applications: initialDemo.applications,
  websites: initialDemo.websites,
  threatIndicators: initialDemo.threatIndicators,
  notifications: initialNotifications,
  integrations: initialDemo.integrations,
  infrastructureHealth: buildInfraHealth('demo', 'DEMO_MODE', true, null),

  settings: initialSettings,
  user: initialAuth,
  sessionLabPhoto: getSessionLabPhoto(),
  recentSearches: loadJsonStorage<string[]>(STORAGE_KEYS.recentSearches, [
    'LAB-PC-04',
    'Suricata',
    '198.51.100.44',
  ]),
  toasts: [],
  mobileNavOpen: false,
  notificationDrawerOpen: false,
  searchOverlayOpen: false,

  setMobileNavOpen: (open) => set({ mobileNavOpen: open }),
  setNotificationDrawerOpen: (open) => set({ notificationDrawerOpen: open }),
  setSearchOverlayOpen: (open) => set({ searchOverlayOpen: open }),

  addToast: (toast) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    set((state) => ({ toasts: [...state.toasts.slice(-3), { ...toast, id }] }));
    window.setTimeout(() => {
      get().dismissToast(id);
    }, 4200);
  },

  dismissToast: (id) =>
    set((state) => ({ toasts: state.toasts.filter((t) => t.id !== id) })),

  addRecentSearch: (term) => {
    const trimmed = term.trim();
    if (!trimmed) return;
    set((state) => {
      const next = [trimmed, ...state.recentSearches.filter((t) => t !== trimmed)].slice(0, 6);
      saveJsonStorage(STORAGE_KEYS.recentSearches, next);
      return { recentSearches: next };
    });
  },

  clearRecentSearches: () => {
    saveJsonStorage(STORAGE_KEYS.recentSearches, []);
    set({ recentSearches: [] });
  },

  startSimulation: () => {
    set({
      dataMode: 'demo',
      backendConnection: 'DEMO_MODE',
      simulationRunning: true,
      monitoringState: 'MONITORING_ACTIVE',
    });
    get().addToast({ title: 'Demo simulation started', tone: 'info' });
  },

  pauseSimulation: () => {
    set((state) => ({
      simulationRunning: false,
      monitoringState: 'MONITORING_PAUSED',
      infrastructureHealth: buildInfraHealth(state.dataMode, state.backendConnection, false, state.backendError),
    }));
    get().addToast({ title: 'Demo simulation paused', tone: 'warning' });
  },

  resumeSimulation: () => {
    set((state) => ({
      simulationRunning: true,
      monitoringState: 'MONITORING_ACTIVE',
      infrastructureHealth: buildInfraHealth(state.dataMode, state.backendConnection, true, state.backendError),
    }));
    get().addToast({ title: 'Demo simulation resumed', tone: 'success' });
  },

  stopSimulation: () => {
    set((state) => ({
      simulationRunning: false,
      monitoringState: 'MONITORING_PAUSED',
      infrastructureHealth: buildInfraHealth(state.dataMode, state.backendConnection, false, state.backendError),
    }));
  },

  tickSimulation: () => {
    const state = get();
    if (state.dataMode !== 'demo' || !state.simulationRunning) return;

    const now = new Date();
    const tick = state.simulationTickCount + 1;
    const onlineDevices = state.devices.filter((d) => d.status !== 'offline');

    const updatedDevices = state.devices.map((dev, idx) => {
      if (dev.status === 'offline') return dev;
      const jitter = Math.sin(tick * 0.7 + idx) * 6 + (Math.random() - 0.5) * 8;
      const nextCpu = Math.max(4, Math.min(98, Math.round(dev.cpuUsage + jitter * 0.5)));
      const nextMem = Math.max(12, Math.min(96, Math.round(dev.memoryUsage + jitter * 0.25)));
      const nextIn = Math.max(0.8, Number((dev.inboundMbps + (Math.random() - 0.48) * 6).toFixed(1)));
      const nextOut = Math.max(0.4, Number((dev.outboundMbps + (Math.random() - 0.48) * 3).toFixed(1)));

      return {
        ...dev,
        cpuUsage: nextCpu,
        memoryUsage: nextMem,
        inboundMbps: nextIn,
        outboundMbps: nextOut,
        networkUsageMbps: Number((nextIn + nextOut).toFixed(1)),
        lastSeen: now.toISOString(),
      };
    });

    const totalIn = Number(
      updatedDevices.reduce((acc, d) => acc + d.inboundMbps, 0).toFixed(1),
    );
    const totalOut = Number(
      updatedDevices.reduce((acc, d) => acc + d.outboundMbps, 0).toFixed(1),
    );
    const spike = tick % 9 === 0 ? 0.68 : Number((0.06 + Math.random() * 0.22).toFixed(2));

    const nextMetric: NetworkMetricPoint = {
      timestamp: now.toISOString(),
      label: now.toTimeString().slice(0, 8),
      inboundMbps: totalIn,
      outboundMbps: totalOut,
      totalMbps: Number((totalIn + totalOut).toFixed(1)),
      activeConnections: Math.round(980 + Math.random() * 380),
      packetLossPct: Number((0.01 + Math.random() * 0.12).toFixed(2)),
      anomalyScore: spike,
    };

    const pickDev = onlineDevices[tick % Math.max(1, onlineDevices.length)] ?? updatedDevices[0]!;
    const categories: SecurityEventLog['category'][] = [
      'Network',
      'DNS / Domain',
      'Endpoint Health',
      'Process',
      'Authentication',
      'Policy',
    ];
    const cat = categories[tick % categories.length] ?? 'Network';
    const sev: Severity = tick % 11 === 0 ? 'high' : tick % 5 === 0 ? 'medium' : 'info';

    const newEvent: SecurityEventLog = {
      id: `EVT-${10000 + tick}`,
      timestamp: now.toISOString(),
      deviceId: pickDev.id,
      hostname: pickDev.hostname,
      category: cat,
      source: 'NETRA Demo Simulator',
      severity: sev,
      description:
        sev === 'high'
          ? `Elevated outbound flow rate (${pickDev.outboundMbps} Mbps) observed on ${pickDev.id}`
          : `Periodic ${cat.toLowerCase()} telemetry sample recorded on ${pickDev.id} (${pickDev.ipAddress})`,
      metadata: {
        ip: pickDev.ipAddress,
        switch: pickDev.switchId,
        cpu: pickDev.cpuUsage,
      },
    };

    set({
      simulationTickCount: tick,
      devices: updatedDevices,
      metrics: [...state.metrics.slice(-29), nextMetric],
      events: [newEvent, ...state.events.slice(0, state.settings.maxLiveEvents - 1)],
    });
  },

  resetDemoData: () => {
    const fresh = generateDemoDataset(Date.now());
    saveJsonStorage(STORAGE_KEYS.alerts, fresh.alerts);
    saveJsonStorage(STORAGE_KEYS.notifications, fresh.notifications);
    set({
      ...fresh,
      simulationTickCount: 0,
      simulationRunning: true,
      dataMode: 'demo',
      backendConnection: 'DEMO_MODE',
      monitoringState: 'MONITORING_ACTIVE',
    });
    get().addToast({
      title: 'Demo dataset reset',
      description: 'Restored 50 simulated endpoints, alerts, and telemetry timelines.',
      tone: 'success',
    });
  },

  updateAlertStatus: async (alertId, status) => {
    const state = get();
    const actor = state.user?.displayName || state.settings.adminDisplayName;
    const now = new Date().toISOString();

    if (state.dataMode !== 'demo' && state.backendConnection === 'API_CONNECTED') {
      try {
        const updated = await netraApiClient.updateAlertStatus(
          state.settings.apiBaseUrl,
          alertId,
          status,
          actor,
        );
        set({
          alerts: state.alerts.map((a) => (a.id === alertId ? updated : a)),
        });
        get().addToast({ title: `Alert ${alertId} marked ${status}`, tone: 'success' });
        return;
      } catch (err) {
        get().addToast({
          title: 'Failed to update alert on backend',
          description: err instanceof Error ? err.message : 'API error',
          tone: 'critical',
        });
        return;
      }
    }

    const nextAlerts = state.alerts.map((a) =>
      a.id === alertId
        ? {
            ...a,
            status,
            timeline: [
              ...a.timeline,
              {
                id: `TL-${Date.now()}`,
                timestamp: now,
                action: `Status changed to ${status}`,
                actor,
              },
            ],
          }
        : a,
    );
    saveJsonStorage(STORAGE_KEYS.alerts, nextAlerts);
    set({ alerts: nextAlerts });
    get().addToast({ title: `Alert ${alertId} updated to ${status}`, tone: 'success' });
  },

  assignAlertAnalyst: (alertId, analyst) => {
    const now = new Date().toISOString();
    const nextAlerts = get().alerts.map((a) =>
      a.id === alertId
        ? {
            ...a,
            assignedAnalyst: analyst,
            timeline: [
              ...a.timeline,
              {
                id: `TL-${Date.now()}`,
                timestamp: now,
                action: `Assigned to ${analyst}`,
                actor: get().user?.displayName || 'SOC Coordinator',
              },
            ],
          }
        : a,
    );
    saveJsonStorage(STORAGE_KEYS.alerts, nextAlerts);
    set({ alerts: nextAlerts });
    get().addToast({ title: `Assigned ${alertId} to ${analyst}`, tone: 'info' });
  },

  addAlertNote: async (alertId, content) => {
    const trimmed = content.trim();
    if (!trimmed) return;
    const state = get();
    const author = state.user?.displayName || state.settings.adminDisplayName;
    const now = new Date().toISOString();

    if (state.dataMode !== 'demo' && state.backendConnection === 'API_CONNECTED') {
      try {
        const updated = await netraApiClient.addAlertNote(
          state.settings.apiBaseUrl,
          alertId,
          author,
          trimmed,
        );
        set({ alerts: state.alerts.map((a) => (a.id === alertId ? updated : a)) });
        get().addToast({ title: 'Investigation note saved to backend', tone: 'success' });
        return;
      } catch (err) {
        get().addToast({
          title: 'Failed to save note to backend',
          description: err instanceof Error ? err.message : 'API error',
          tone: 'critical',
        });
        return;
      }
    }

    const nextAlerts = state.alerts.map((a) =>
      a.id === alertId
        ? {
            ...a,
            notes: [
              ...a.notes,
              { id: `NOTE-${Date.now()}`, author, timestamp: now, content: trimmed },
            ],
            timeline: [
              ...a.timeline,
              {
                id: `TL-${Date.now()}`,
                timestamp: now,
                action: 'Investigation note recorded',
                actor: author,
              },
            ],
          }
        : a,
    );
    saveJsonStorage(STORAGE_KEYS.alerts, nextAlerts);
    set({ alerts: nextAlerts });
    get().addToast({ title: 'Investigation note added (Demo local)', tone: 'success' });
  },

  assignDeviceLocation: (deviceId, row, seat) => {
    set((state) => ({
      devices: state.devices.map((d) =>
        d.id === deviceId
          ? {
              ...d,
              labPosition: {
                row,
                seat,
                zone: row <= 'C' ? 'North Wing (Glass Partition)' : 'South Wing (Window Side)',
                isDemoMapping: true,
              },
            }
          : d,
      ),
    }));
    get().addToast({
      title: `Assigned ${deviceId} to Row ${row} • Seat ${seat}`,
      tone: 'info',
    });
  },

  markNotificationRead: (id) => {
    const next = get().notifications.map((n) => (n.id === id ? { ...n, read: true } : n));
    saveJsonStorage(STORAGE_KEYS.notifications, next);
    set({ notifications: next });
  },

  markAllNotificationsRead: () => {
    const next = get().notifications.map((n) => ({ ...n, read: true }));
    saveJsonStorage(STORAGE_KEYS.notifications, next);
    set({ notifications: next });
    get().addToast({ title: 'All notifications marked read', tone: 'info' });
  },

  clearNotifications: () => {
    saveJsonStorage(STORAGE_KEYS.notifications, []);
    set({ notifications: [] });
    get().addToast({ title: 'Notification center cleared', tone: 'info' });
  },

  updateSettings: (patch) => {
    const next = { ...get().settings, ...patch };
    saveJsonStorage(STORAGE_KEYS.settings, next);
    set({ settings: next });
  },

  restoreDefaultSettings: () => {
    saveJsonStorage(STORAGE_KEYS.settings, DEFAULT_SETTINGS);
    set({ settings: DEFAULT_SETTINGS });
    get().addToast({ title: 'Default configuration restored', tone: 'success' });
  },

  clearLocalPreferences: () => {
    Object.values(STORAGE_KEYS).forEach((k) => {
      try {
        localStorage.removeItem(k);
      } catch {
        // ignore
      }
    });
    setSessionLabPhoto(null);
    set({ settings: DEFAULT_SETTINGS, sessionLabPhoto: null, recentSearches: [] });
    get().addToast({ title: 'Local preferences cleared', tone: 'warning' });
  },

  setLabPhotoPreview: (dataUrl) => {
    setSessionLabPhoto(dataUrl);
    set({ sessionLabPhoto: dataUrl });
  },

  checkBackendHealth: async () => {
    const { settings, dataMode, simulationRunning } = get();
    try {
      const health = await netraApiClient.checkHealth(settings.apiBaseUrl);
      const nextConn: BackendConnectionState = dataMode === 'demo' ? 'DEMO_MODE' : 'API_CONNECTED';
      set({
        backendConnection: nextConn,
        backendError: null,
        lastBackendCheck: health.timestamp || new Date().toISOString(),
        infrastructureHealth: buildInfraHealth(dataMode, 'API_CONNECTED', simulationRunning, null),
      });
      get().addToast({
        title: 'Backend health check passed',
        description: `${health.service} v${health.version} (${health.database})`,
        tone: 'success',
      });
      return true;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Backend connection failed';
      set({
        backendConnection: dataMode === 'demo' ? 'DEMO_MODE' : 'API_NOT_CONNECTED',
        backendError: message,
        lastBackendCheck: new Date().toISOString(),
        monitoringState: dataMode === 'demo' ? get().monitoringState : 'DATA_SOURCE_OFFLINE',
        infrastructureHealth: buildInfraHealth(dataMode, 'API_NOT_CONNECTED', simulationRunning, message),
      });
      get().addToast({
        title: 'Backend health check failed',
        description: message,
        tone: 'critical',
      });
      return false;
    }
  },

  setDataMode: async (mode) => {
    const { settings } = get();
    if (mode === 'demo') {
      get().disconnectWebSocket();
      const fresh = generateDemoDataset(Date.now());
      set({
        dataMode: 'demo',
        backendConnection: 'DEMO_MODE',
        monitoringState: get().simulationRunning ? 'MONITORING_ACTIVE' : 'MONITORING_PAUSED',
        backendError: null,
        devices: fresh.devices,
        metrics: fresh.metrics,
        alerts: loadJsonStorage<SecurityAlert[]>(STORAGE_KEYS.alerts, fresh.alerts),
        events: fresh.events,
        infrastructureHealth: buildInfraHealth('demo', 'DEMO_MODE', get().simulationRunning, null),
      });
      get().addToast({ title: 'Switched to Demo Mode', tone: 'info' });
      return;
    }

    // Attempt real FastAPI connection; NEVER fake API_CONNECTED if offline
    try {
      await netraApiClient.checkHealth(settings.apiBaseUrl);
      const [devRes, alertRes, eventRes, metricRes, notifRes] = await Promise.all([
        netraApiClient.fetchDevices(settings.apiBaseUrl),
        netraApiClient.fetchAlerts(settings.apiBaseUrl),
        netraApiClient.fetchEvents(settings.apiBaseUrl),
        netraApiClient.fetchNetworkMetrics(settings.apiBaseUrl),
        netraApiClient.fetchNotifications(settings.apiBaseUrl),
      ]);

      set({
        dataMode: mode,
        backendConnection: 'API_CONNECTED',
        monitoringState: 'MONITORING_ACTIVE',
        backendError: null,
        simulationRunning: false,
        devices: devRes.items,
        alerts: alertRes.items,
        events: eventRes.items,
        metrics: metricRes.items,
        notifications: notifRes.items,
        infrastructureHealth: buildInfraHealth(mode, 'API_CONNECTED', false, null),
      });

      if (mode === 'ws') {
        get().connectWebSocket();
      } else {
        get().disconnectWebSocket();
      }
      get().addToast({
        title: mode === 'ws' ? 'Connected to API + WebSocket mode' : 'Connected to REST API mode',
        tone: 'success',
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unable to reach FastAPI backend.';
      set({
        dataMode: mode,
        backendConnection: 'API_NOT_CONNECTED',
        monitoringState: 'DATA_SOURCE_OFFLINE',
        backendError: message,
        simulationRunning: false,
        infrastructureHealth: buildInfraHealth(mode, 'API_NOT_CONNECTED', false, message),
      });
      get().addToast({
        title: 'API Not Connected',
        description: `${message} Switch back to Demo Mode or start the FastAPI server.`,
        tone: 'critical',
      });
    }
  },

  connectWebSocket: () => {
    get().disconnectWebSocket();
    const { wsUrl } = get().settings;
    set({ wsStatus: 'connecting', wsStatusDetail: `Connecting to ${wsUrl}...` });

    wsInstance = new NetraWebSocketClient(wsUrl, {
      onOpen: () => {
        set({
          wsStatus: 'connected',
          wsStatusDetail: `Streaming from ${wsUrl}`,
          monitoringState: 'MONITORING_ACTIVE',
        });
      },
      onClose: (reason) => {
        set({
          wsStatus: 'disconnected',
          wsStatusDetail: reason,
        });
      },
      onError: (message) => {
        set({
          wsStatus: 'error',
          wsStatusDetail: message,
        });
      },
      onReconnectScheduled: (attempt, delayMs) => {
        set({
          wsStatus: 'connecting',
          wsStatusDetail: `Reconnect #${attempt} scheduled in ${Math.round(delayMs / 1000)}s`,
        });
      },
      onMessage: (envelope: WsMonitoringEnvelope) => {
        if (envelope.type === 'network.metric') {
          const metric = envelope.payload as NetworkMetricPoint;
          set((s) => ({ metrics: [...s.metrics.slice(-29), metric] }));
        } else if (envelope.type === 'security.event') {
          const evt = envelope.payload as SecurityEventLog;
          set((s) => ({ events: [evt, ...s.events.slice(0, s.settings.maxLiveEvents - 1)] }));
        } else if (envelope.type === 'security.alert') {
          const alert = envelope.payload as SecurityAlert;
          set((s) => ({ alerts: [alert, ...s.alerts] }));
        }
      },
    });
    wsInstance.connect();
  },

  disconnectWebSocket: () => {
    if (wsInstance) {
      wsInstance.disconnect();
      wsInstance = null;
    }
    set({ wsStatus: 'disconnected', wsStatusDetail: null });
  },

  loginDemoUser: (displayName, role) => {
    const user: AuthUser = {
      id: `USR-${Date.now()}`,
      username: 'mradul0710',
      displayName: displayName.trim() || 'Mradul Sharma',
      email: get().settings.adminEmail,
      role,
      authMode: 'demo-local',
    };
    saveJsonStorage(STORAGE_KEYS.auth, user);
    set({ user });
    get().addToast({ title: `Signed in as ${user.role} (Demo Access)`, tone: 'info' });
  },

  logoutUser: () => {
    try {
      localStorage.removeItem(STORAGE_KEYS.auth);
    } catch {
      // ignore
    }
    set({ user: null });
  },
}));
