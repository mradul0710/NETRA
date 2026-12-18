import {
  Activity,
  AppWindow,
  BarChart3,
  BellRing,
  Building2,
  Cpu,
  FileText,
  Globe,
  LayoutDashboard,
  Network,
  Plug,
  Radar,
  Settings,
  ShieldAlert,
  type LucideIcon,
} from 'lucide-react';

export interface NavItemConfig {
  id: string;
  label: string;
  path: string;
  icon: LucideIcon;
  section: 'Operations' | 'Telemetry' | 'Security' | 'Platform';
}

export const NAV_ITEMS: NavItemConfig[] = [
  { id: 'overview', label: 'Overview', path: '/', icon: LayoutDashboard, section: 'Operations' },
  { id: 'monitoring', label: 'Live Monitoring', path: '/monitoring', icon: Activity, section: 'Operations' },
  { id: 'laboratory', label: 'Laboratory', path: '/laboratory', icon: Building2, section: 'Operations' },
  { id: 'devices', label: 'Connected Devices', path: '/devices', icon: Cpu, section: 'Operations' },

  { id: 'topology', label: 'Network Topology', path: '/topology', icon: Network, section: 'Telemetry' },
  { id: 'traffic', label: 'Network Traffic', path: '/traffic', icon: BarChart3, section: 'Telemetry' },
  { id: 'applications', label: 'Application Activity', path: '/applications', icon: AppWindow, section: 'Telemetry' },
  { id: 'websites', label: 'Website Activity', path: '/websites', icon: Globe, section: 'Telemetry' },

  { id: 'alerts', label: 'Security Alerts', path: '/alerts', icon: ShieldAlert, section: 'Security' },
  { id: 'events', label: 'Event Logs', path: '/events', icon: FileText, section: 'Security' },
  { id: 'threat-intel', label: 'Threat Intelligence', path: '/threat-intel', icon: Radar, section: 'Security' },

  { id: 'reports', label: 'Reports & Analytics', path: '/reports', icon: BellRing, section: 'Platform' },
  { id: 'integrations', label: 'Integrations', path: '/integrations', icon: Plug, section: 'Platform' },
  { id: 'settings', label: 'Settings', path: '/settings', icon: Settings, section: 'Platform' },
];
