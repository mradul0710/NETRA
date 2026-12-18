export type Severity = 'critical' | 'high' | 'medium' | 'low' | 'info';

export type DeviceConnectionStatus = 'online' | 'degraded' | 'offline';
export type SecurityHealthStatus = 'healthy' | 'warning' | 'critical' | 'offline';

export type DataSourceMode = 'demo' | 'api' | 'ws';
export type BackendConnectionState = 'DEMO_MODE' | 'API_CONNECTED' | 'API_NOT_CONNECTED';
export type MonitoringState = 'MONITORING_ACTIVE' | 'MONITORING_PAUSED' | 'DATA_SOURCE_OFFLINE';

export type UserRole =
  | 'Super Administrator'
  | 'Administrator'
  | 'SOC Analyst'
  | 'Read-only Viewer';

export interface AuthUser {
  id: string;
  username: string;
  displayName: string;
  email: string;
  role: UserRole;
  authMode: 'demo-local' | 'api-jwt';
}

export interface LabPosition {
  row: 'A' | 'B' | 'C' | 'D' | 'E';
  seat: number; // 1..10
  zone: string;
  isDemoMapping: boolean;
}

export interface DeviceHistoryEntry {
  id: string;
  timestamp: string;
  event: string;
  details: string;
  actor: string;
}

export interface EndpointDevice {
  id: string; // e.g. LAB-PC-01
  hostname: string;
  ipAddress: string;
  macAddress: string;
  os: string;
  osVersion: string;
  agentVersion: string;
  switchId: string;
  vlan: string;
  status: DeviceConnectionStatus;
  securityHealth: SecurityHealthStatus;
  cpuUsage: number; // %
  memoryUsage: number; // %
  diskUsage: number; // %
  networkUsageMbps: number;
  inboundMbps: number;
  outboundMbps: number;
  uptimeHours: number;
  lastSeen: string;
  alertCount: number;
  labPosition: LabPosition;
  history: DeviceHistoryEntry[];
  source: 'demo' | 'api';
}

export interface NetworkMetricPoint {
  timestamp: string;
  label: string;
  inboundMbps: number;
  outboundMbps: number;
  totalMbps: number;
  activeConnections: number;
  packetLossPct: number;
  anomalyScore: number;
}

export interface ProtocolMetric {
  protocol: 'HTTPS' | 'DNS' | 'SSH' | 'SMB' | 'RDP' | 'NTP' | 'ICMP' | 'OTHER';
  bytesMB: number;
  sharePct: number;
  connections: number;
}

export type AlertType =
  | 'Suspicious outbound connection'
  | 'Unexpected network activity'
  | 'Repeated failed connections'
  | 'Unauthorized device detected'
  | 'Suspicious application'
  | 'Blacklisted domain'
  | 'Unusual traffic pattern'
  | 'Endpoint health warning';

export type AlertStatus = 'New' | 'Investigating' | 'Resolved' | 'False Positive';

export interface InvestigationNote {
  id: string;
  author: string;
  timestamp: string;
  content: string;
}

export interface AlertTimelineStep {
  id: string;
  timestamp: string;
  action: string;
  actor: string;
}

export interface SecurityAlert {
  id: string; // e.g., ALT-2026-001
  deviceId: string;
  hostname: string;
  source: 'Suricata IDS' | 'Wazuh Agent' | 'NETRA Correlation' | 'Endpoint Telemetry';
  detectionType: AlertType;
  severity: Severity;
  timestamp: string;
  description: string;
  status: AlertStatus;
  assignedAnalyst: string;
  notes: InvestigationNote[];
  timeline: AlertTimelineStep[];
  sourceIndicator?: string;
}

export type EventCategory =
  | 'Network'
  | 'Authentication'
  | 'Process'
  | 'DNS / Domain'
  | 'Endpoint Health'
  | 'Policy';

export interface SecurityEventLog {
  id: string; // EVT-...
  timestamp: string;
  deviceId: string;
  hostname: string;
  category: EventCategory;
  source: string;
  severity: Severity;
  description: string;
  metadata?: Record<string, string | number>;
}

export interface ApplicationActivityRecord {
  id: string;
  deviceId: string;
  hostname: string;
  application: string;
  processName: string;
  category: 'Development' | 'Browser' | 'System' | 'Security' | 'Productivity' | 'Unverified';
  startTime: string;
  endTime: string | null;
  durationMinutes: number;
  status: 'Running' | 'Stopped';
  cpuAvgPct: number;
}

export type DomainCategory =
  | 'Educational'
  | 'Productivity'
  | 'Social Media'
  | 'Entertainment'
  | 'Unknown'
  | 'Suspicious';

export type DomainClassification = 'Approved' | 'Monitored' | 'Flagged' | 'Blocked';

export interface WebsiteActivityRecord {
  id: string;
  deviceId: string;
  hostname: string;
  domain: string;
  timestamp: string;
  durationMinutes: number | null;
  category: DomainCategory;
  classification: DomainClassification;
  tlsSniOnly: boolean; // Explicit HTTPS limitation indicator
  requestCount: number;
}

export interface ThreatIndicator {
  id: string;
  indicator: string;
  type: 'Domain' | 'IPv4' | 'CIDR' | 'Hash';
  category: string;
  reputation: 'Malicious' | 'Suspicious' | 'Watchlist' | 'Benign';
  confidence: number;
  source: string;
  firstSeen: string;
  lastSeen: string;
  correlatedAlerts: number;
  affectedDevices: string[];
  isDemoIndicator: boolean;
}

export interface NetraNotification {
  id: string;
  title: string;
  message: string;
  severity: Severity;
  timestamp: string;
  read: boolean;
  alertId?: string;
  route?: string;
}

export interface InfrastructureServiceHealth {
  id: string;
  name: string;
  status: 'operational' | 'degraded' | 'offline' | 'demo';
  latencyMs: number | null;
  details: string;
  lastChecked: string;
}

export interface NetraSettings {
  labName: string;
  organization: string;
  timezone: string;
  dateFormat: 'YYYY-MM-DD HH:mm' | 'DD MMM YYYY, HH:mm' | 'MM/DD/YYYY hh:mm a';
  dashboardRefreshSec: number;
  simulationIntervalMs: number;
  simulationSpeed: 1 | 2 | 5;
  autoRefresh: boolean;
  maxLiveEvents: number;
  theme: 'dark' | 'light';
  density: 'comfortable' | 'compact';
  sidebarCollapsed: boolean;
  showChartAnimations: boolean;
  apiBaseUrl: string;
  wsUrl: string;
  preferredDataMode: DataSourceMode;
  alertMinSeverity: Severity;
  soundNotifications: boolean;
  desktopNotifications: boolean;
  adminDisplayName: string;
  adminEmail: string;
}

export interface IntegrationModuleStatus {
  id: 'wazuh' | 'suricata' | 'nmap' | 'endpoint';
  name: string;
  role: string;
  status: 'not-configured' | 'standby' | 'error';
  endpoint: string;
  authMethod: string;
  capabilities: string[];
  notes: string;
}
