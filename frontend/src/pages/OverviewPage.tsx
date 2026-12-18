import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Activity,
  AlertOctagon,
  Cpu,
  Gauge,
  Network,
  Radio,
  Server,
  ShieldAlert,
  Wifi,
  WifiOff,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useNetraStore } from '@/stores/useNetraStore';
import { formatMbps, formatTimestamp } from '@/utils/format';
import { Card } from '@/components/ui/Card';
import { KpiCard } from '@/components/ui/KpiCard';
import { LabPhotoFrame } from '@/components/ui/LabPhotoFrame';
import { AlertStatusBadge, Badge, SeverityBadge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';

type RangeWindow = '1h' | '6h' | '24h';

export default function OverviewPage() {
  const navigate = useNavigate();
  const [range, setRange] = useState<RangeWindow>('6h');

  const devices = useNetraStore((s) => s.devices);
  const metrics = useNetraStore((s) => s.metrics);
  const alerts = useNetraStore((s) => s.alerts);
  const events = useNetraStore((s) => s.events);
  const infra = useNetraStore((s) => s.infrastructureHealth);
  const dataMode = useNetraStore((s) => s.dataMode);
  const dateFormat = useNetraStore((s) => s.settings.dateFormat);

  const onlineDevices = useMemo(() => devices.filter((d) => d.status === 'online'), [devices]);
  const degradedDevices = useMemo(() => devices.filter((d) => d.status === 'degraded'), [devices]);
  const offlineDevices = useMemo(() => devices.filter((d) => d.status === 'offline'), [devices]);

  const activeAlerts = useMemo(
    () => alerts.filter((a) => a.status === 'New' || a.status === 'Investigating'),
    [alerts],
  );
  const criticalAlerts = useMemo(
    () => activeAlerts.filter((a) => a.severity === 'critical'),
    [activeAlerts],
  );

  const avgCpu = useMemo(() => {
    const active = devices.filter((d) => d.status !== 'offline');
    if (active.length === 0) return 0;
    return Math.round(active.reduce((sum, d) => sum + d.cpuUsage, 0) / active.length);
  }, [devices]);

  const latestMetric = metrics[metrics.length - 1];
  const visibleMetrics = useMemo(() => {
    if (range === '1h') return metrics.slice(-8);
    if (range === '6h') return metrics.slice(-18);
    return metrics;
  }, [metrics, range]);

  const healthDistribution = useMemo(() => {
    const counts = { healthy: 0, warning: 0, critical: 0, offline: 0 };
    devices.forEach((d) => {
      counts[d.securityHealth] += 1;
    });
    return [
      { name: 'Healthy', value: counts.healthy, color: '#35C98A' },
      { name: 'Warning', value: counts.warning, color: '#E8AA48' },
      { name: 'Critical', value: counts.critical, color: '#F05B64' },
      { name: 'Offline', value: counts.offline, color: '#666E7D' },
    ];
  }, [devices]);

  const severityBreakdown = useMemo(() => {
    const counts = { critical: 0, high: 0, medium: 0, low: 0, info: 0 };
    events.forEach((e) => {
      counts[e.severity] += 1;
    });
    return [
      { name: 'Critical', count: counts.critical, color: '#F05B64' },
      { name: 'High', count: counts.high, color: '#E8AA48' },
      { name: 'Medium', count: counts.medium, color: '#D6B77A' },
      { name: 'Low', count: counts.low, color: '#36C5F0' },
      { name: 'Info', count: counts.info, color: '#666E7D' },
    ];
  }, [events]);

  const threatCategories = useMemo(() => {
    const map = new Map<string, number>();
    alerts.forEach((a) => {
      map.set(a.detectionType, (map.get(a.detectionType) ?? 0) + 1);
    });
    return Array.from(map.entries())
      .map(([type, count]) => ({ type, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 6);
  }, [alerts]);

  const topActiveDevices = useMemo(
    () =>
      [...devices]
        .filter((d) => d.status !== 'offline')
        .sort((a, b) => b.networkUsageMbps - a.networkUsageMbps)
        .slice(0, 6),
    [devices],
  );

  return (
    <div className="page-stack">
      <div className="page-header">
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 4 }}>
            <Badge tone={dataMode === 'demo' ? 'gold' : 'info'} dot>
              {dataMode === 'demo' ? 'SIMULATED LAB TELEMETRY' : 'LIVE BACKEND TELEMETRY'}
            </Badge>
          </div>
          <h1 className="page-title">Security Operations Center</h1>
          <p className="page-subtitle">Centralized Laboratory Infrastructure Intelligence</p>
        </div>

        <div className="page-actions">
          <div className="netra-tabs" role="group" aria-label="Dashboard time range">
            {(['1h', '6h', '24h'] as RangeWindow[]).map((r) => (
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
          <Button variant="cyan" onClick={() => navigate('/monitoring')}>
            <Radio size={15} /> Live Console
          </Button>
        </div>
      </div>

      {/* 8 KPI CARDS */}
      <div className="grid-kpi">
        <KpiCard
          label="Total Endpoints"
          value={devices.length}
          statusLabel="5 Rows • 50 Registered"
          tone="gold"
          icon={<Server size={18} />}
          tooltip="Total authorized computer laboratory workstations tracked by NETRA"
          onClick={() => navigate('/devices')}
        />
        <KpiCard
          label="Online Endpoints"
          value={onlineDevices.length + degradedDevices.length}
          statusLabel={`${degradedDevices.length} degraded health`}
          tone="success"
          icon={<Wifi size={18} />}
          trend="+2.1% vs baseline"
          trendPositive
          tooltip="Endpoints actively checking in with telemetry heartbeat"
          onClick={() => navigate('/laboratory')}
        />
        <KpiCard
          label="Offline Endpoints"
          value={offlineDevices.length}
          statusLabel="Powered off / unreachable"
          tone="warning"
          icon={<WifiOff size={18} />}
          tooltip="Endpoints with missed heartbeat beyond threshold"
          onClick={() => navigate('/devices')}
        />
        <KpiCard
          label="Active Alerts"
          value={activeAlerts.length}
          statusLabel={`${alerts.length} total recorded`}
          tone={activeAlerts.length > 0 ? 'warning' : 'success'}
          icon={<ShieldAlert size={18} />}
          tooltip="Alerts currently in New or Investigating workflow state"
          onClick={() => navigate('/alerts')}
        />
        <KpiCard
          label="Critical Incidents"
          value={criticalAlerts.length}
          statusLabel={criticalAlerts.length > 0 ? 'Immediate triage required' : 'Nominal posture'}
          tone={criticalAlerts.length > 0 ? 'critical' : 'success'}
          icon={<AlertOctagon size={18} />}
          tooltip="Unresolved critical severity security detections"
          onClick={() => navigate('/alerts')}
        />
        <KpiCard
          label="Network Events"
          value={events.length}
          statusLabel="Centralized log stream"
          tone="cyan"
          icon={<Activity size={18} />}
          trend="Streaming"
          trendPositive
          tooltip="Aggregated security and network metadata events"
          onClick={() => navigate('/events')}
        />
        <KpiCard
          label="Average CPU Usage"
          value={`${avgCpu}%`}
          statusLabel="Across active endpoints"
          tone={avgCpu > 75 ? 'warning' : 'cyan'}
          icon={<Cpu size={18} />}
          tooltip="Mean processor utilization across online lab machines"
          onClick={() => navigate('/applications')}
        />
        <KpiCard
          label="Network Throughput"
          value={formatMbps(latestMetric?.totalMbps ?? 0)}
          statusLabel={`In ${latestMetric?.inboundMbps.toFixed(0) ?? 0} / Out ${latestMetric?.outboundMbps.toFixed(0) ?? 0} Mbps`}
          tone="cyan"
          icon={<Gauge size={18} />}
          trend={`${latestMetric?.activeConnections ?? 0} conns`}
          trendPositive
          tooltip="Aggregate laboratory ingress and egress throughput"
          onClick={() => navigate('/traffic')}
        />
      </div>

      {/* A. Laboratory Overview & B. Endpoint Health */}
      <div className="grid-asymmetric">
        <Card
          title="Laboratory Physical Overview"
          subtitle="Authorized facility visual anchor & workstation mapping reference"
          action={
            <Button size="sm" variant="secondary" onClick={() => navigate('/laboratory')}>
              Open Lab Map →
            </Button>
          }
        >
          <LabPhotoFrame compact />
        </Card>

        <Card
          title="Endpoint Security Health"
          subtitle="Distribution across 50 registered lab endpoints"
          action={
            <Button size="sm" variant="ghost" onClick={() => navigate('/devices')}>
              Inventory →
            </Button>
          }
        >
          <div style={{ height: 220 }}>
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={healthDistribution}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={56}
                  outerRadius={84}
                  paddingAngle={3}
                >
                  {healthDistribution.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    background: 'var(--bg-elevated)',
                    border: '1px solid var(--border-default)',
                    borderRadius: 8,
                    fontSize: 12,
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 8, marginTop: 6 }}>
            {healthDistribution.map((item) => (
              <div
                key={item.name}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '6px 10px',
                  borderRadius: 'var(--radius-xs)',
                  background: 'var(--bg-elevated)',
                  fontSize: '0.78rem',
                }}
              >
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <span style={{ width: 8, height: 8, borderRadius: '50%', background: item.color }} />
                  {item.name}
                </span>
                <span className="mono" style={{ fontWeight: 600 }}>
                  {item.value}
                </span>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* C. Network Traffic & D. Security Events Severity Breakdown */}
      <div className="grid-asymmetric">
        <Card
          title="Laboratory Network Traffic"
          subtitle={`Inbound vs Outbound Mbps (${range.toUpperCase()} window)`}
          action={
            <Button size="sm" variant="secondary" onClick={() => navigate('/traffic')}>
              Traffic Analytics →
            </Button>
          }
        >
          <div style={{ height: 260 }}>
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={visibleMetrics}>
                <defs>
                  <linearGradient id="netraIn" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#36C5F0" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#36C5F0" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="netraOut" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#D6B77A" stopOpacity={0.32} />
                    <stop offset="95%" stopColor="#D6B77A" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(146,153,167,0.12)" />
                <XAxis dataKey="label" stroke="#9299A7" fontSize={11} />
                <YAxis stroke="#9299A7" fontSize={11} unit=" Mb" />
                <Tooltip
                  contentStyle={{
                    background: 'var(--bg-elevated)',
                    border: '1px solid var(--border-default)',
                    borderRadius: 8,
                    fontSize: 12,
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="inboundMbps"
                  name="Inbound Mbps"
                  stroke="#36C5F0"
                  strokeWidth={2}
                  fill="url(#netraIn)"
                />
                <Area
                  type="monotone"
                  dataKey="outboundMbps"
                  name="Outbound Mbps"
                  stroke="#D6B77A"
                  strokeWidth={2}
                  fill="url(#netraOut)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card
          title="Security Events Breakdown"
          subtitle="Severity distribution across recent telemetry"
          action={
            <Button size="sm" variant="ghost" onClick={() => navigate('/events')}>
              View Logs →
            </Button>
          }
        >
          <div style={{ height: 260 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={severityBreakdown} layout="vertical" margin={{ left: 10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(146,153,167,0.12)" />
                <XAxis type="number" stroke="#9299A7" fontSize={11} />
                <YAxis dataKey="name" type="category" stroke="#9299A7" fontSize={11} width={60} />
                <Tooltip
                  contentStyle={{
                    background: 'var(--bg-elevated)',
                    border: '1px solid var(--border-default)',
                    borderRadius: 8,
                    fontSize: 12,
                  }}
                />
                <Bar dataKey="count" name="Events" radius={[0, 6, 6, 0]}>
                  {severityBreakdown.map((item) => (
                    <Cell key={item.name} fill={item.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      {/* E. Recent Alerts & G. Infrastructure Health */}
      <div className="grid-asymmetric">
        <Card
          title="Recent Security Alerts"
          subtitle="Latest detections awaiting or under SOC analyst review"
          action={
            <Button size="sm" variant="secondary" onClick={() => navigate('/alerts')}>
              Manage Alerts →
            </Button>
          }
        >
          <div className="table-scroll">
            <table className="netra-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Endpoint</th>
                  <th>Detection</th>
                  <th>Severity</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {alerts.slice(0, 5).map((alert) => (
                  <tr
                    key={alert.id}
                    className="clickable"
                    onClick={() => navigate('/alerts')}
                  >
                    <td className="mono">{alert.id}</td>
                    <td className="mono">{alert.deviceId}</td>
                    <td>{alert.detectionType}</td>
                    <td>
                      <SeverityBadge severity={alert.severity} />
                    </td>
                    <td>
                      <AlertStatusBadge status={alert.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        <Card
          title="Infrastructure Health"
          subtitle="Honest operational state of NETRA platform components"
          action={
            <Button size="sm" variant="ghost" onClick={() => navigate('/integrations')}>
              Integrations →
            </Button>
          }
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {infra.map((svc) => (
              <div
                key={svc.id}
                style={{
                  padding: '10px 12px',
                  borderRadius: 'var(--radius-sm)',
                  background: 'var(--bg-elevated)',
                  border: '1px solid var(--border-subtle)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 10,
                }}
              >
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontWeight: 600, fontSize: '0.84rem' }}>{svc.name}</div>
                  <div style={{ fontSize: '0.74rem', color: 'var(--text-secondary)' }}>{svc.details}</div>
                </div>
                <Badge
                  tone={
                    svc.status === 'operational'
                      ? 'success'
                      : svc.status === 'demo'
                        ? 'gold'
                        : svc.status === 'degraded'
                          ? 'warning'
                          : 'critical'
                  }
                  dot
                >
                  {svc.status.toUpperCase()}
                </Badge>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* F. Recent Activity, H. Top Active Devices, I. Threat Summary, J. Monitoring Timeline */}
      <div className="grid-2">
        <Card
          title="Top Active Workstations"
          subtitle="Highest live bandwidth utilization across laboratory endpoints"
          action={
            <Button size="sm" variant="ghost" onClick={() => navigate('/devices')}>
              All 50 PCs →
            </Button>
          }
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {topActiveDevices.map((dev) => (
              <button
                key={dev.id}
                type="button"
                onClick={() => navigate(`/devices/${dev.id}`)}
                style={{
                  textAlign: 'left',
                  background: 'var(--bg-elevated)',
                  border: '1px solid var(--border-subtle)',
                  borderRadius: 'var(--radius-sm)',
                  padding: '10px 12px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 10,
                }}
              >
                <div>
                  <div className="mono" style={{ fontWeight: 600, fontSize: '0.84rem' }}>
                    {dev.id}{' '}
                    <span style={{ color: 'var(--text-muted)', fontWeight: 400 }}>
                      ({dev.ipAddress})
                    </span>
                  </div>
                  <div style={{ fontSize: '0.74rem', color: 'var(--text-secondary)' }}>
                    Row {dev.labPosition.row} • Seat {dev.labPosition.seat} • CPU {dev.cpuUsage}%
                  </div>
                </div>
                <span className="mono" style={{ color: 'var(--accent-cyan)', fontWeight: 600 }}>
                  {formatMbps(dev.networkUsageMbps)}
                </span>
              </button>
            ))}
          </div>
        </Card>

        <Card
          title="Threat Summary & Anomaly Timeline"
          subtitle="Alert category density & recent stream"
          action={
            <Button size="sm" variant="ghost" onClick={() => navigate('/threat-intel')}>
              Threat Intel →
            </Button>
          }
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {threatCategories.map((cat) => (
              <div key={cat.type} style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem' }}>
                  <span>{cat.type}</span>
                  <span className="mono" style={{ color: 'var(--accent-gold)' }}>
                    {cat.count}
                  </span>
                </div>
                <div
                  style={{
                    height: 6,
                    borderRadius: 999,
                    background: 'var(--bg-elevated)',
                    overflow: 'hidden',
                  }}
                >
                  <div
                    style={{
                      width: `${Math.min(100, cat.count * 24)}%`,
                      height: '100%',
                      background: 'linear-gradient(90deg, var(--accent-gold), var(--accent-cyan))',
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* F + J: Recent Activity & Monitoring Timeline */}
      <div className="grid-asymmetric">
        <Card
          title="Recent Endpoint & Network Activity"
          subtitle="Latest telemetry entries from centralized event stream"
          action={
            <Button size="sm" variant="ghost" onClick={() => navigate('/events')}>
              Full Stream →
            </Button>
          }
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {events.slice(0, 5).map((ev) => (
              <div
                key={ev.id}
                style={{
                  padding: '9px 12px',
                  borderRadius: 'var(--radius-sm)',
                  background: 'var(--bg-elevated)',
                  border: '1px solid var(--border-subtle)',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 10,
                }}
              >
                <div style={{ minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span className="mono" style={{ fontSize: '0.78rem', color: 'var(--accent-cyan)' }}>
                      {ev.deviceId}
                    </span>
                    <span style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                      {ev.category}
                    </span>
                  </div>
                  <div
                    style={{
                      fontSize: '0.8rem',
                      color: 'var(--text-secondary)',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {ev.description}
                  </div>
                </div>
                <span className="mono" style={{ fontSize: '0.72rem', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                  {formatTimestamp(ev.timestamp, dateFormat)}
                </span>
              </div>
            ))}
          </div>
        </Card>

        <Card
          title="Monitoring Anomaly Timeline"
          subtitle="Rolling anomaly score & active connection trend"
          action={
            <Button size="sm" variant="ghost" onClick={() => navigate('/topology')}>
              <Network size={14} /> Topology
            </Button>
          }
        >
          <div style={{ height: 220 }}>
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={visibleMetrics}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(146,153,167,0.12)" />
                <XAxis dataKey="label" stroke="#9299A7" fontSize={11} />
                <YAxis stroke="#9299A7" fontSize={11} domain={[0, 1]} />
                <Tooltip
                  contentStyle={{
                    background: 'var(--bg-elevated)',
                    border: '1px solid var(--border-default)',
                    borderRadius: 8,
                    fontSize: 12,
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="anomalyScore"
                  name="Anomaly Score"
                  stroke="#F05B64"
                  fill="rgba(240, 91, 100, 0.2)"
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>
    </div>
  );
}
