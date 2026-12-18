import { useMemo, useState } from 'react';
import { Download } from 'lucide-react';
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
import { exportToCsv } from '@/utils/export';
import { formatMbps, formatTimestamp } from '@/utils/format';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge, SeverityBadge } from '@/components/ui/Badge';

const PROTO_COLORS = ['#36C5F0', '#D6B77A', '#35C98A', '#E8AA48', '#F05B64', '#8A94A6', '#56B6C2', '#C678DD'];

export default function NetworkTrafficPage() {
  const dataMode = useNetraStore((s) => s.dataMode);
  const metrics = useNetraStore((s) => s.metrics);
  const protocols = useNetraStore((s) => s.protocols);
  const devices = useNetraStore((s) => s.devices);
  const events = useNetraStore((s) => s.events);
  const dateFormat = useNetraStore((s) => s.settings.dateFormat);
  const addToast = useNetraStore((s) => s.addToast);

  const [deviceFilter, setDeviceFilter] = useState('all');
  const [protocolFilter, setProtocolFilter] = useState('all');
  const [direction, setDirection] = useState<'all' | 'inbound' | 'outbound'>('all');
  const [windowSize, setWindowSize] = useState<'6' | '15' | 'all'>('all');

  const visibleMetrics = useMemo(() => {
    if (windowSize === '6') return metrics.slice(-6);
    if (windowSize === '15') return metrics.slice(-15);
    return metrics;
  }, [metrics, windowSize]);

  const topTalkers = useMemo(() => {
    const list =
      deviceFilter === 'all' ? devices : devices.filter((d) => d.id === deviceFilter);
    return [...list]
      .filter((d) => d.status !== 'offline')
      .sort((a, b) => b.networkUsageMbps - a.networkUsageMbps)
      .slice(0, 10);
  }, [devices, deviceFilter]);

  const visibleProtocols = useMemo(
    () => (protocolFilter === 'all' ? protocols : protocols.filter((p) => p.protocol === protocolFilter)),
    [protocols, protocolFilter],
  );

  const anomalyEvents = useMemo(
    () =>
      events
        .filter((e) => e.category === 'Network' || e.severity === 'high' || e.severity === 'critical')
        .filter((e) => (deviceFilter === 'all' ? true : e.deviceId === deviceFilter))
        .slice(0, 12),
    [events, deviceFilter],
  );

  const latest = metrics[metrics.length - 1];

  return (
    <div className="page-stack">
      <div className="page-header">
        <div>
          <div style={{ marginBottom: 4 }}>
            <Badge tone={dataMode === 'demo' ? 'gold' : 'info'} dot>
              {dataMode === 'demo' ? 'SIMULATED TRAFFIC TELEMETRY' : 'BACKEND COLLECTOR TELEMETRY'}
            </Badge>
          </div>
          <h1 className="page-title">Network Traffic Analytics</h1>
          <p className="page-subtitle">
            Ingress/egress throughput, protocol breakdown, top communicating endpoints, and flow anomalies
          </p>
        </div>

        <Button
          variant="primary"
          onClick={() => {
            exportToCsv(metrics, 'netra-network-metrics.csv');
            addToast({ title: 'Exported network metrics to CSV', tone: 'success' });
          }}
        >
          <Download size={14} /> Export Metrics CSV
        </Button>
      </div>

      <div className="filter-bar">
        <select
          className="netra-select"
          value={deviceFilter}
          onChange={(e) => setDeviceFilter(e.target.value)}
          aria-label="Filter by device"
        >
          <option value="all">All Lab Devices</option>
          {devices.map((d) => (
            <option key={d.id} value={d.id}>
              {d.id} ({d.ipAddress})
            </option>
          ))}
        </select>

        <select
          className="netra-select"
          value={protocolFilter}
          onChange={(e) => setProtocolFilter(e.target.value)}
          aria-label="Filter by protocol"
        >
          <option value="all">All Protocols</option>
          {protocols.map((p) => (
            <option key={p.protocol} value={p.protocol}>
              {p.protocol}
            </option>
          ))}
        </select>

        <select
          className="netra-select"
          value={direction}
          onChange={(e) => setDirection(e.target.value as typeof direction)}
          aria-label="Filter traffic direction"
        >
          <option value="all">Inbound &amp; Outbound</option>
          <option value="inbound">Inbound Only</option>
          <option value="outbound">Outbound Only</option>
        </select>

        <select
          className="netra-select"
          value={windowSize}
          onChange={(e) => setWindowSize(e.target.value as typeof windowSize)}
          aria-label="Select time window"
        >
          <option value="6">Last 6 Samples</option>
          <option value="15">Last 15 Samples</option>
          <option value="all">Full Window</option>
        </select>
      </div>

      <div className="grid-3">
        <Card title="Current Inbound">
          <div className="mono" style={{ fontSize: '1.65rem', fontWeight: 700, color: 'var(--accent-cyan)' }}>
            {formatMbps(latest?.inboundMbps ?? 0)}
          </div>
        </Card>
        <Card title="Current Outbound">
          <div className="mono" style={{ fontSize: '1.65rem', fontWeight: 700, color: 'var(--accent-gold)' }}>
            {formatMbps(latest?.outboundMbps ?? 0)}
          </div>
        </Card>
        <Card title="Combined Throughput">
          <div className="mono" style={{ fontSize: '1.65rem', fontWeight: 700 }}>
            {formatMbps(latest?.totalMbps ?? 0)}
          </div>
        </Card>
      </div>

      <div className="grid-asymmetric">
        <Card title="Traffic Over Time (Mbps)" subtitle="Direction-filtered ingress and egress rates">
          <div style={{ height: 280 }}>
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={visibleMetrics}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(146,153,167,0.12)" />
                <XAxis dataKey="label" stroke="#9299A7" fontSize={11} />
                <YAxis stroke="#9299A7" fontSize={11} unit=" Mb" />
                <Tooltip />
                {direction !== 'outbound' && (
                  <Area
                    type="monotone"
                    dataKey="inboundMbps"
                    name="Inbound Mbps"
                    stroke="#36C5F0"
                    fill="rgba(54,197,240,0.22)"
                  />
                )}
                {direction !== 'inbound' && (
                  <Area
                    type="monotone"
                    dataKey="outboundMbps"
                    name="Outbound Mbps"
                    stroke="#D6B77A"
                    fill="rgba(214,183,122,0.2)"
                  />
                )}
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card title="Protocol Distribution" subtitle="Measured volume share (MB)">
          <div style={{ height: 220 }}>
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={visibleProtocols} dataKey="bytesMB" nameKey="protocol" innerRadius={52} outerRadius={84}>
                  {visibleProtocols.map((p, idx) => (
                    <Cell key={p.protocol} fill={PROTO_COLORS[idx % PROTO_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 6, fontSize: '0.76rem' }}>
            {visibleProtocols.map((p, idx) => (
              <div key={p.protocol} style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 8px', background: 'var(--bg-elevated)', borderRadius: 6 }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <span style={{ width: 8, height: 8, borderRadius: '50%', background: PROTO_COLORS[idx % PROTO_COLORS.length] }} />
                  {p.protocol}
                </span>
                <span className="mono">{p.sharePct}%</span>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <div className="grid-2">
        <Card title="Traffic by Top Communicating Endpoints" subtitle="Active workstation bandwidth rankings">
          <div style={{ height: 280 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={topTalkers}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(146,153,167,0.12)" />
                <XAxis dataKey="id" stroke="#9299A7" fontSize={10} />
                <YAxis stroke="#9299A7" fontSize={11} unit=" Mb" />
                <Tooltip />
                <Bar dataKey="inboundMbps" name="Inbound Mbps" fill="#36C5F0" radius={[4, 4, 0, 0]} />
                <Bar dataKey="outboundMbps" name="Outbound Mbps" fill="#D6B77A" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card title="Traffic Anomaly & Network Events">
          <div className="table-scroll">
            <table className="netra-table">
              <thead>
                <tr>
                  <th>Endpoint</th>
                  <th>Severity</th>
                  <th>Description</th>
                  <th>Time</th>
                </tr>
              </thead>
              <tbody>
                {anomalyEvents.map((ev) => (
                  <tr key={ev.id}>
                    <td className="mono">{ev.deviceId}</td>
                    <td>
                      <SeverityBadge severity={ev.severity} />
                    </td>
                    <td style={{ fontSize: '0.78rem' }}>{ev.description}</td>
                    <td className="mono" style={{ fontSize: '0.72rem', whiteSpace: 'nowrap' }}>
                      {formatTimestamp(ev.timestamp, dateFormat)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </div>
  );
}
