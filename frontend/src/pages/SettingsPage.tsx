import { useRef, useState, type ChangeEvent } from 'react';
import { Activity, CheckCircle2, Download, RefreshCw, RotateCcw, Trash2, Upload } from 'lucide-react';
import { useNetraStore } from '@/stores/useNetraStore';
import { exportToJson, validateImportedConfig } from '@/utils/export';
import type { DataSourceMode, NetraSettings, Severity } from '@/types/netra';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Tabs } from '@/components/ui/Tabs';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';

type SettingsTab = 'general' | 'monitoring' | 'appearance' | 'backend' | 'alerts' | 'profile' | 'data';

export default function SettingsPage() {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [tab, setTab] = useState<SettingsTab>('general');
  const [confirmAction, setConfirmAction] = useState<null | 'reset-demo' | 'clear-prefs' | 'restore-defaults'>(null);

  const settings = useNetraStore((s) => s.settings);
  const updateSettings = useNetraStore((s) => s.updateSettings);
  const restoreDefaultSettings = useNetraStore((s) => s.restoreDefaultSettings);
  const clearLocalPreferences = useNetraStore((s) => s.clearLocalPreferences);
  const resetDemoData = useNetraStore((s) => s.resetDemoData);
  const dataMode = useNetraStore((s) => s.dataMode);
  const setDataMode = useNetraStore((s) => s.setDataMode);
  const backendConnection = useNetraStore((s) => s.backendConnection);
  const backendError = useNetraStore((s) => s.backendError);
  const lastBackendCheck = useNetraStore((s) => s.lastBackendCheck);
  const checkBackendHealth = useNetraStore((s) => s.checkBackendHealth);
  const simulationRunning = useNetraStore((s) => s.simulationRunning);
  const pauseSimulation = useNetraStore((s) => s.pauseSimulation);
  const resumeSimulation = useNetraStore((s) => s.resumeSimulation);
  const devices = useNetraStore((s) => s.devices);
  const alerts = useNetraStore((s) => s.alerts);
  const user = useNetraStore((s) => s.user);
  const addToast = useNetraStore((s) => s.addToast);

  const handleImportConfig = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const result = validateImportedConfig(String(reader.result ?? ''));
      if (!result.valid || !result.data) {
        addToast({
          title: 'Configuration import rejected',
          description: result.error,
          tone: 'critical',
        });
        return;
      }
      updateSettings(result.data);
      addToast({ title: 'Settings imported and validated', tone: 'success' });
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="page-stack">
      <div className="page-header">
        <div>
          <h1 className="page-title">Settings &amp; Configuration</h1>
          <p className="page-subtitle">
            Local preferences are persisted in browser storage in Demo Mode and are not written to a remote server unless connected
          </p>
        </div>
        <Badge tone="gold">PERSISTED LOCALLY (BROWSER STORAGE)</Badge>
      </div>

      <Tabs
        active={tab}
        onChange={setTab}
        tabs={[
          { id: 'general', label: 'General' },
          { id: 'monitoring', label: 'Monitoring' },
          { id: 'appearance', label: 'Appearance' },
          { id: 'backend', label: 'Backend & API' },
          { id: 'alerts', label: 'Alerts' },
          { id: 'profile', label: 'User Profile' },
          { id: 'data', label: 'Data & Reset' },
        ]}
      />

      {tab === 'general' && (
        <Card title="General Laboratory Settings">
          <div className="grid-2">
            <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: '0.82rem' }}>
              Laboratory Name
              <input
                className="netra-input"
                value={settings.labName}
                onChange={(e) => updateSettings({ labName: e.target.value })}
              />
            </label>
            <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: '0.82rem' }}>
              Organization
              <input
                className="netra-input"
                value={settings.organization}
                onChange={(e) => updateSettings({ organization: e.target.value })}
              />
            </label>
            <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: '0.82rem' }}>
              Timezone
              <input
                className="netra-input"
                value={settings.timezone}
                onChange={(e) => updateSettings({ timezone: e.target.value })}
              />
            </label>
            <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: '0.82rem' }}>
              Date Format
              <select
                className="netra-select"
                value={settings.dateFormat}
                onChange={(e) =>
                  updateSettings({ dateFormat: e.target.value as NetraSettings['dateFormat'] })
                }
              >
                <option value="YYYY-MM-DD HH:mm">YYYY-MM-DD HH:mm</option>
                <option value="DD MMM YYYY, HH:mm">DD MMM YYYY, HH:mm</option>
                <option value="MM/DD/YYYY hh:mm a">MM/DD/YYYY hh:mm a</option>
              </select>
            </label>
          </div>
        </Card>
      )}

      {tab === 'monitoring' && (
        <Card title="Telemetry Simulation & Refresh">
          <div className="grid-2">
            <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: '0.82rem' }}>
              Simulation Interval (ms)
              <select
                className="netra-select"
                value={settings.simulationIntervalMs}
                onChange={(e) => updateSettings({ simulationIntervalMs: Number(e.target.value) })}
              >
                <option value={1500}>1.5 seconds</option>
                <option value={3000}>3.0 seconds (Default)</option>
                <option value={5000}>5.0 seconds</option>
                <option value={10000}>10.0 seconds</option>
              </select>
            </label>

            <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: '0.82rem' }}>
              Maximum Live Events Retained
              <select
                className="netra-select"
                value={settings.maxLiveEvents}
                onChange={(e) => updateSettings({ maxLiveEvents: Number(e.target.value) })}
              >
                <option value={60}>60 events</option>
                <option value={120}>120 events</option>
                <option value={250}>250 events</option>
              </select>
            </label>
          </div>

          <div style={{ marginTop: 16, display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <Button
              variant={simulationRunning ? 'secondary' : 'primary'}
              onClick={simulationRunning ? pauseSimulation : resumeSimulation}
            >
              <Activity size={14} /> {simulationRunning ? 'Pause Demo Simulation' : 'Resume Demo Simulation'}
            </Button>
          </div>
        </Card>
      )}

      {tab === 'appearance' && (
        <Card title="Interface Appearance & Density">
          <div className="grid-2">
            <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: '0.82rem' }}>
              Theme
              <select
                className="netra-select"
                value={settings.theme}
                onChange={(e) => updateSettings({ theme: e.target.value as 'dark' | 'light' })}
              >
                <option value="dark">PIXORA Dark SOC (Default)</option>
                <option value="light">Light High-Contrast</option>
              </select>
            </label>

            <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: '0.82rem' }}>
              Layout Density
              <select
                className="netra-select"
                value={settings.density}
                onChange={(e) => updateSettings({ density: e.target.value as 'comfortable' | 'compact' })}
              >
                <option value="comfortable">Comfortable</option>
                <option value="compact">Compact Operator</option>
              </select>
            </label>

            <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.84rem' }}>
              <input
                type="checkbox"
                checked={settings.sidebarCollapsed}
                onChange={(e) => updateSettings({ sidebarCollapsed: e.target.checked })}
              />
              Collapse Sidebar Navigation by Default
            </label>

            <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.84rem' }}>
              <input
                type="checkbox"
                checked={settings.showChartAnimations}
                onChange={(e) => updateSettings({ showChartAnimations: e.target.checked })}
              />
              Enable Chart Motion Transitions
            </label>
          </div>
        </Card>
      )}

      {tab === 'backend' && (
        <Card title="FastAPI Backend & Telemetry Transport">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
              <Badge
                tone={
                  backendConnection === 'API_CONNECTED'
                    ? 'success'
                    : backendConnection === 'API_NOT_CONNECTED'
                      ? 'critical'
                      : 'gold'
                }
                dot
              >
                {backendConnection}
              </Badge>
              {lastBackendCheck && (
                <span className="mono" style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                  Last checked: {lastBackendCheck}
                </span>
              )}
            </div>

            {backendError && (
              <div
                style={{
                  padding: 10,
                  borderRadius: 'var(--radius-sm)',
                  background: 'var(--status-critical-soft)',
                  border: '1px solid rgba(240,91,100,0.35)',
                  fontSize: '0.8rem',
                  color: 'var(--status-critical)',
                }}
              >
                {backendError}
              </div>
            )}

            <div className="grid-2">
              <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: '0.82rem' }}>
                API Base URL
                <input
                  className="netra-input mono"
                  value={settings.apiBaseUrl}
                  onChange={(e) => updateSettings({ apiBaseUrl: e.target.value })}
                />
              </label>

              <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: '0.82rem' }}>
                WebSocket Endpoint URL
                <input
                  className="netra-input mono"
                  value={settings.wsUrl}
                  onChange={(e) => updateSettings({ wsUrl: e.target.value })}
                />
              </label>
            </div>

            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <Button variant="primary" onClick={() => checkBackendHealth()}>
                <CheckCircle2 size={14} /> Run Health Check
              </Button>
              {(['demo', 'api', 'ws'] as DataSourceMode[]).map((mode) => (
                <Button
                  key={mode}
                  variant={dataMode === mode ? 'cyan' : 'secondary'}
                  onClick={() => setDataMode(mode)}
                >
                  Use {mode.toUpperCase()} Mode
                </Button>
              ))}
            </div>
          </div>
        </Card>
      )}

      {tab === 'alerts' && (
        <Card title="Alert & Notification Preferences">
          <div className="grid-2">
            <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: '0.82rem' }}>
              Minimum Notification Severity
              <select
                className="netra-select"
                value={settings.alertMinSeverity}
                onChange={(e) => updateSettings({ alertMinSeverity: e.target.value as Severity })}
              >
                <option value="info">All Severities (Info+)</option>
                <option value="low">Low+</option>
                <option value="medium">Medium+</option>
                <option value="high">High+</option>
                <option value="critical">Critical Only</option>
              </select>
            </label>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, justifyContent: 'center' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.84rem' }}>
                <input
                  type="checkbox"
                  checked={settings.soundNotifications}
                  onChange={(e) => updateSettings({ soundNotifications: e.target.checked })}
                />
                Alert Sound Indicator (when permitted)
              </label>
              <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.84rem' }}>
                <input
                  type="checkbox"
                  checked={settings.desktopNotifications}
                  onChange={(e) => updateSettings({ desktopNotifications: e.target.checked })}
                />
                Desktop Notification Prompts
              </label>
            </div>
          </div>
        </Card>
      )}

      {tab === 'profile' && (
        <Card title="Administrator Profile">
          <div className="grid-2">
            <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: '0.82rem' }}>
              Display Name
              <input
                className="netra-input"
                value={settings.adminDisplayName}
                onChange={(e) => updateSettings({ adminDisplayName: e.target.value })}
              />
            </label>
            <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: '0.82rem' }}>
              Contact Email
              <input
                className="netra-input"
                value={settings.adminEmail}
                onChange={(e) => updateSettings({ adminEmail: e.target.value })}
              />
            </label>
            <div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Active Role</div>
              <Badge tone="gold">{user?.role ?? 'Not signed in'}</Badge>
            </div>
            <div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Authentication Mode</div>
              <span className="mono" style={{ fontSize: '0.82rem' }}>{user?.authMode ?? 'none'}</span>
            </div>
          </div>
        </Card>
      )}

      {tab === 'data' && (
        <Card title="Data Export, Import & Destructive Controls">
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json"
            style={{ display: 'none' }}
            onChange={handleImportConfig}
          />
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
            <Button
              variant="primary"
              onClick={() => {
                exportToJson({ settings, devices, alerts }, 'netra-demo-backup.json');
                addToast({ title: 'Exported demo dataset & settings JSON', tone: 'success' });
              }}
            >
              <Download size={14} /> Export Demo Snapshot (JSON)
            </Button>

            <Button variant="secondary" onClick={() => fileInputRef.current?.click()}>
              <Upload size={14} /> Import &amp; Validate Settings JSON
            </Button>

            <Button variant="danger" onClick={() => setConfirmAction('reset-demo')}>
              <RefreshCw size={14} /> Reset Demo Data
            </Button>

            <Button variant="danger" onClick={() => setConfirmAction('clear-prefs')}>
              <Trash2 size={14} /> Clear Local Preferences
            </Button>

            <Button variant="danger" onClick={() => setConfirmAction('restore-defaults')}>
              <RotateCcw size={14} /> Restore Default Config
            </Button>
          </div>
        </Card>
      )}

      <ConfirmDialog
        open={confirmAction !== null}
        onClose={() => setConfirmAction(null)}
        onConfirm={() => {
          if (confirmAction === 'reset-demo') resetDemoData();
          if (confirmAction === 'clear-prefs') clearLocalPreferences();
          if (confirmAction === 'restore-defaults') restoreDefaultSettings();
        }}
        title="Confirm Destructive Action"
        description={
          confirmAction === 'reset-demo'
            ? 'Reset all simulated endpoints, alert investigation notes, and telemetry streams back to initial defaults?'
            : confirmAction === 'clear-prefs'
              ? 'Clear all locally persisted preferences, recent searches, and session lab photo?'
              : 'Restore all NETRA configuration options to factory defaults?'
        }
        confirmLabel="Proceed"
      />
    </div>
  );
}
