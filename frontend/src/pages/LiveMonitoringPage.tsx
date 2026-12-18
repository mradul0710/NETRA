import { useMemo, useState } from 'react';
import {
  Activity,
  Download,
  Pause,
  Play,
  RotateCcw,
  Search,
  ShieldAlert,
  Wifi,
} from 'lucide-react';
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useNetraStore } from '@/stores/useNetraStore';
import { exportToCsv } from '@/utils/export';
import { formatMbps, formatTimestamp } from '@/utils/format';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge, SeverityBadge } from '@/components/ui/Badge';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { EmptyState } from '@/components/ui/EmptyState';

export default function LiveMonitoringPage() {
  const dataMode = useNetraStore((s) => s.dataMode);
  const simulationRunning = useNetraStore((s) => s.simulationRunning);
  const startSimulation = useNetraStore((s) => s.startSimulation);
  const pauseSimulation = useNetraStore((s) => s.pauseSimulation);
  const resumeSimulation = useNetraStore((s) => s.resumeSimulation);
  const resetDemoData = useNetraStore((s) => s.resetDemoData);
  const settings = useNetraStore((s) => s.settings);
  const updateSettings = useNetraStore((s) => s.updateSettings);

  const metrics = useNetraStore((s) => s.metrics);
  const devices = useNetraStore((s) => s.devices);
  const events = useNetraStore((s) => s.events);
  const addToast = useNetraStore((s) => s.addToast);

  const [range, setRange] = useState<'10m' | '30m' | 'all'>('all');
  const [deviceFilter, setDeviceFilter] = useState<string>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [severityFilter, setSeverityFilter] = useState<string>('all');
  const [query, setQuery] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);

  const latest = metrics[metrics.length - 1];
  const chartMetrics = useMemo(() => {
    if (range === '10m') return metrics.slice(-8);
    if (range === '30m') return metrics.slice(-16);
    return metrics;
  }, [metrics, range]);

  const filteredEvents = useMemo(() => {
    const q = query.trim().toLowerCase();
    return events.filter((ev) => {
      if (deviceFilter !== 'all' && ev.deviceId !== deviceFilter) return false;
      if (categoryFilter !== 'all' && ev.category !== categoryFilter) return false;
      if (severityFilter !== 'all' && ev.severity !== severityFilter) return false;
      if (!q) return true;
      return (
        ev.id.toLowerCase().includes(q) ||
        ev.deviceId.toLowerCase().includes(q) ||
        ev.description.toLowerCase().includes(q)
      );
    });
  }, [events, deviceFilter, categoryFilter, severityFilter, query]);

  const suspiciousEvents = useMemo(
    () => events.filter((e) => e.severity === 'critical' || e.severity === 'high').slice(0, 5),
    [events],
  );

  return (
    <div className="page-stack">
      <div className="page-header">
        <div>
          <div style={{ display: 'flex', gap: 8, marginBottom: 4 }}>
            <Badge tone={dataMode === 'demo' ? 'gold' : 'info'} dot>
              {dataMode === 'demo' ? 'CONTROLLED DEMO SIMULATION' : 'BACKEND STREAM MODE'}
            </Badge>
            <Badge tone={simulationRunning ? 'success' : 'warning'} dot>
              {simulationRunning ? 'STREAMING' : 'PAUSED'}
            </Badge>
          </div>
          <h1 className="page-title">Live Monitoring</h1>
          <p className="page-subtitle">
            Real-time telemetry console. Browser mode uses controlled simulation; live packet capture requires an authorized backend Suricata/Wazuh collector.
          </p>
        </div>

        <div className="page-actions">
          {!simulationRunning ? (
            <Button
              variant="primary"
              onClick={events.length > 0 ? resumeSimulation : startSimulation}
            >
              <Play size={14} /> {events.length > 0 ? 'Resume Simulation' : 'Start Simulation'}
            </Button>
          ) : (
            <Button variant="secondary" onClick={pauseSimulation}>
              <Pause size={14} /> Pause
            </Button>
          )}
          <select
            className="netra-select"
            value={settings.simulationSpeed}
            onChange={(e) => updateSettings({ simulationSpeed: Number(e.target.value) as 1 | 2 | 5 })}
            aria-label="Simulation speed"
          >
            <option value={1}>1x Speed</option>
            <option value={2}>2x Speed</option>
            <option value={5}>5x Speed</option>
          </select>
          <Button variant="danger" onClick={() => setConfirmReset(true)}>
            <RotateCcw size={14} /> Reset Demo
          </Button>
          <Button
            variant="cyan"
            onClick={() => {
              exportToCsv(filteredEvents, 'netra-live-events.csv');
              addToast({ title: `Exported ${filteredEvents.length} live events`, tone: 'success' });
            }}
          >
            <Download size={14} /> Export Events
          </Button>
        </div>
      </div>

      {/* Live Metrics Strip */}
      <div className="grid-kpi">
        <Card title="Incoming Traffic" action={<Wifi size={16} color="var(--accent-cyan)" />}>
          <div className="mono" style={{ fontSize: '1.6rem', fontWeight: 700, color: 'var(--accent-cyan)' }}>
            {formatMbps(latest?.inboundMbps ?? 0)}
          </div>
        </Card>
        <Card title="Outgoing Traffic" action={<Activity size={16} color="var(--accent-gold)" />}>
          <div className="mono" style={{ fontSize: '1.6rem', fontWeight: 700, color: 'var(--accent-gold)' }}>
            {formatMbps(latest?.outboundMbps ?? 0)}
          </div>
        </Card>
        <Card title="Total Throughput">
          <div className="mono" style={{ fontSize: '1.6rem', fontWeight: 700 }}>
            {formatMbps(latest?.totalMbps ?? 0)}
          </div>
        </Card>
        <Card title="Active Connections" action={<ShieldAlert size={16} color="var(--status-warning)" />}>
          <div className="mono" style={{ fontSize: '1.6rem', fontWeight: 700 }}>
            {latest?.activeConnections ?? 0}
          </div>
          <div style={{ fontSize: '0.74rem', color: 'var(--text-secondary)', marginTop: 4 }}>
            Loss: {latest?.packetLossPct ?? 0}% • Anomaly: {latest?.anomalyScore ?? 0}
          </div>
        </Card>
      </div>

      <div className="grid-asymmetric">
        <Card
          title="Live Traffic History"
          subtitle="Rolling ingress and egress rate"
          action={
            <div className="netra-tabs">
              {(['10m', '30m', 'all'] as const).map((r) => (
                <button
                  key={r}
                  type="button"
                  className={`netra-tab ${range === r ? 'active' : ''}`}
                  onClick={() => setRange(r)}
                >
                  {r.toUpperCase()}
                </button>
              ))}
            </div>
          }
        >
          <div style={{ height: 260 }}>
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartMetrics}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(146,153,167,0.12)" />
                <XAxis dataKey="label" stroke="#9299A7" fontSize={11} />
                <YAxis stroke="#9299A7" fontSize={11} unit=" Mb" />
                <Tooltip />
                <Area
                  type="monotone"
                  dataKey="inboundMbps"
                  name="Inbound"
                  stroke="#36C5F0"
                  fill="rgba(54,197,240,0.2)"
                  isAnimationActive={settings.showChartAnimations}
                />
                <Area
                  type="monotone"
                  dataKey="outboundMbps"
                  name="Outbound"
                  stroke="#D6B77A"
                  fill="rgba(214,183,122,0.18)"
                  isAnimationActive={settings.showChartAnimations}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card title="Suspicious Activity Indicators" subtitle="High & critical stream highlights">
          {suspiciousEvents.length === 0 ? (
            <EmptyState
              title="No suspicious spikes"
              description="No high or critical stream events currently flagged."
            />
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {suspiciousEvents.map((ev) => (
                <div
                  key={ev.id}
                  style={{
                    padding: 10,
                    borderRadius: 'var(--radius-sm)',
                    background: 'var(--bg-elevated)',
                    border: '1px solid rgba(240, 91, 100, 0.28)',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                    <span className="mono" style={{ fontSize: '0.78rem', color: 'var(--accent-gold)' }}>
                      {ev.deviceId}
                    </span>
                    <SeverityBadge severity={ev.severity} />
                  </div>
                  <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>{ev.description}</div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      {/* Filters & Live Event Stream */}
      <div className="filter-bar">
        <div style={{ position: 'relative', flex: '1 1 220px' }}>
          <Search
            size={15}
            style={{
              position: 'absolute',
              left: 10,
              top: '50%',
              transform: 'translateY(-50%)',
              color: 'var(--text-muted)',
            }}
          />
          <input
            className="netra-input"
            style={{ width: '100%', paddingLeft: 32 }}
            placeholder="Search live event stream..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>

        <select
          className="netra-select"
          value={deviceFilter}
          onChange={(e) => setDeviceFilter(e.target.value)}
          aria-label="Filter by device"
        >
          <option value="all">All 50 Devices</option>
          {devices.map((d) => (
            <option key={d.id} value={d.id}>
              {d.id}
            </option>
          ))}
        </select>

        <select
          className="netra-select"
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          aria-label="Filter by category"
        >
          <option value="all">All Categories</option>
          <option value="Network">Network</option>
          <option value="Authentication">Authentication</option>
          <option value="Process">Process</option>
          <option value="DNS / Domain">DNS / Domain</option>
          <option value="Endpoint Health">Endpoint Health</option>
          <option value="Policy">Policy</option>
        </select>

        <select
          className="netra-select"
          value={severityFilter}
          onChange={(e) => setSeverityFilter(e.target.value)}
          aria-label="Filter by severity"
        >
          <option value="all">All Severities</option>
          <option value="critical">Critical</option>
          <option value="high">High</option>
          <option value="medium">Medium</option>
          <option value="low">Low</option>
          <option value="info">Informational</option>
        </select>
      </div>

      <Card title={`Real-Time Event Stream (${filteredEvents.length})`}>
        <div className="table-scroll">
          <table className="netra-table">
            <thead>
              <tr>
                <th>Time</th>
                <th>Event ID</th>
                <th>Device</th>
                <th>Category</th>
                <th>Severity</th>
                <th>Source</th>
                <th>Description</th>
              </tr>
            </thead>
            <tbody>
              {filteredEvents.slice(0, 35).map((ev) => (
                <tr key={ev.id}>
                  <td className="mono" style={{ whiteSpace: 'nowrap', fontSize: '0.75rem' }}>
                    {formatTimestamp(ev.timestamp, settings.dateFormat)}
                  </td>
                  <td className="mono">{ev.id}</td>
                  <td className="mono" style={{ color: 'var(--accent-cyan)' }}>{ev.deviceId}</td>
                  <td>{ev.category}</td>
                  <td>
                    <SeverityBadge severity={ev.severity} />
                  </td>
                  <td style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>{ev.source}</td>
                  <td>{ev.description}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <ConfirmDialog
        open={confirmReset}
        onClose={() => setConfirmReset(false)}
        onConfirm={resetDemoData}
        title="Reset Demo Telemetry Dataset"
        description="This will restore all 50 simulated workstations, alerts, and network timelines back to baseline."
        confirmLabel="Reset Dataset"
      />
    </div>
  );
}
