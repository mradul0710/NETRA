import { useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Cpu, Download, HardDrive, Network, ShieldAlert, WifiOff } from 'lucide-react';
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useNetraStore } from '@/stores/useNetraStore';
import { exportToCsv } from '@/utils/export';
import { formatDurationMinutes, formatMbps, formatTimestamp } from '@/utils/format';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Tabs } from '@/components/ui/Tabs';
import { AlertStatusBadge, Badge, DeviceStatusBadge, HealthBadge, SeverityBadge } from '@/components/ui/Badge';
import { EmptyState } from '@/components/ui/EmptyState';

type DeviceTab =
  | 'overview'
  | 'health'
  | 'network'
  | 'applications'
  | 'websites'
  | 'events'
  | 'history';

export default function DeviceDetailPage() {
  const { deviceId } = useParams<{ deviceId: string }>();
  const navigate = useNavigate();

  const devices = useNetraStore((s) => s.devices);
  const alerts = useNetraStore((s) => s.alerts);
  const events = useNetraStore((s) => s.events);
  const applications = useNetraStore((s) => s.applications);
  const websites = useNetraStore((s) => s.websites);
  const dateFormat = useNetraStore((s) => s.settings.dateFormat);

  const [tab, setTab] = useState<DeviceTab>('overview');

  const device = useMemo(() => devices.find((d) => d.id === deviceId), [devices, deviceId]);

  const deviceAlerts = useMemo(
    () => alerts.filter((a) => a.deviceId === device?.id),
    [alerts, device?.id],
  );
  const deviceEvents = useMemo(
    () => events.filter((e) => e.deviceId === device?.id),
    [events, device?.id],
  );
  const deviceApps = useMemo(
    () => applications.filter((a) => a.deviceId === device?.id),
    [applications, device?.id],
  );
  const deviceWebs = useMemo(
    () => websites.filter((w) => w.deviceId === device?.id),
    [websites, device?.id],
  );

  const deviceTimeline = useMemo(() => {
    if (!device) return [];
    const baseCpu = device.cpuUsage;
    const baseNet = device.networkUsageMbps;
    return Array.from({ length: 12 }, (_, idx) => ({
      slot: `-${(11 - idx) * 5}m`,
      cpu: device.status === 'offline' ? 0 : Math.max(5, Math.min(99, Math.round(baseCpu + Math.sin(idx) * 9))),
      memory: device.status === 'offline' ? 0 : Math.max(10, Math.min(98, Math.round(device.memoryUsage + Math.cos(idx) * 4))),
      throughput: device.status === 'offline' ? 0 : Number(Math.max(0.5, baseNet + Math.sin(idx * 0.8) * 12).toFixed(1)),
    }));
  }, [device]);

  if (!device) {
    return (
      <div className="page-stack">
        <Button variant="ghost" onClick={() => navigate('/devices')} style={{ alignSelf: 'flex-start' }}>
          <ArrowLeft size={15} /> Back to Connected Devices
        </Button>
        <EmptyState
          title="Endpoint Not Found"
          description={`No registered laboratory endpoint matches identifier "${deviceId ?? ''}".`}
          action={
            <Button variant="primary" onClick={() => navigate('/devices')}>
              View All Devices
            </Button>
          }
        />
      </div>
    );
  }

  return (
    <div className="page-stack">
      <div className="page-header">
        <div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate('/devices')}
            style={{ marginBottom: 8, paddingLeft: 0 }}
          >
            <ArrowLeft size={14} /> Connected Devices
          </Button>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <h1 className="page-title mono">{device.id}</h1>
            <DeviceStatusBadge status={device.status} />
            <HealthBadge health={device.securityHealth} />
          </div>
          <p className="page-subtitle">
            {device.hostname} • {device.ipAddress} • Row {device.labPosition.row} Seat {device.labPosition.seat} ({device.labPosition.zone})
          </p>
        </div>

        <div className="page-actions">
          <Button
            variant="secondary"
            onClick={() =>
              exportToCsv(
                [
                  {
                    id: device.id,
                    hostname: device.hostname,
                    ip: device.ipAddress,
                    mac: device.macAddress,
                    os: device.os,
                    status: device.status,
                    health: device.securityHealth,
                    cpu: device.cpuUsage,
                    memory: device.memoryUsage,
                    network_mbps: device.networkUsageMbps,
                  },
                ],
                `${device.id}-profile.csv`,
              )
            }
          >
            <Download size={14} /> Export Endpoint CSV
          </Button>
        </div>
      </div>

      {device.status === 'offline' && (
        <div
          style={{
            padding: '12px 16px',
            borderRadius: 'var(--radius-md)',
            background: 'var(--bg-elevated)',
            border: '1px solid var(--border-default)',
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            color: 'var(--text-secondary)',
            fontSize: '0.84rem',
          }}
        >
          <WifiOff size={17} color="var(--status-warning)" />
          <span>
            This endpoint is currently <strong>OFFLINE</strong>. Live CPU, memory, and bandwidth metrics are
            zeroed; last known heartbeat was {formatTimestamp(device.lastSeen, dateFormat)}.
          </span>
        </div>
      )}

      <Tabs
        active={tab}
        onChange={setTab}
        tabs={[
          { id: 'overview', label: 'Overview' },
          { id: 'health', label: 'System Health' },
          { id: 'network', label: 'Network' },
          { id: 'applications', label: 'Applications', count: deviceApps.length },
          { id: 'websites', label: 'Website Activity', count: deviceWebs.length },
          { id: 'events', label: 'Security Events', count: deviceEvents.length + deviceAlerts.length },
          { id: 'history', label: 'History', count: device.history.length },
        ]}
      />

      {tab === 'overview' && (
        <div className="grid-2">
          <Card title="Endpoint Hardware & Network Identity">
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 12, fontSize: '0.84rem' }}>
              <div>
                <div style={{ color: 'var(--text-muted)', fontSize: '0.73rem' }}>IPv4 Address</div>
                <div className="mono">{device.ipAddress}</div>
              </div>
              <div>
                <div style={{ color: 'var(--text-muted)', fontSize: '0.73rem' }}>MAC Address</div>
                <div className="mono">{device.macAddress}</div>
              </div>
              <div>
                <div style={{ color: 'var(--text-muted)', fontSize: '0.73rem' }}>Operating System</div>
                <div>{device.os} ({device.osVersion})</div>
              </div>
              <div>
                <div style={{ color: 'var(--text-muted)', fontSize: '0.73rem' }}>Telemetry Agent</div>
                <div className="mono">{device.agentVersion}</div>
              </div>
              <div>
                <div style={{ color: 'var(--text-muted)', fontSize: '0.73rem' }}>Access Switch</div>
                <div className="mono">{device.switchId}</div>
              </div>
              <div>
                <div style={{ color: 'var(--text-muted)', fontSize: '0.73rem' }}>VLAN Assignment</div>
                <div className="mono">{device.vlan}</div>
              </div>
              <div>
                <div style={{ color: 'var(--text-muted)', fontSize: '0.73rem' }}>Lab Seat (Demo Map)</div>
                <div>Row {device.labPosition.row} • Seat {device.labPosition.seat}</div>
              </div>
              <div>
                <div style={{ color: 'var(--text-muted)', fontSize: '0.73rem' }}>Uptime</div>
                <div className="mono">{device.uptimeHours} hours</div>
              </div>
            </div>
          </Card>

          <Card title="Associated Security Alerts">
            {deviceAlerts.length === 0 ? (
              <EmptyState
                icon={<ShieldAlert size={24} />}
                title="No Active Alerts"
                description="No security alerts are currently correlated to this workstation."
              />
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {deviceAlerts.map((a) => (
                  <div
                    key={a.id}
                    style={{
                      padding: 12,
                      borderRadius: 'var(--radius-sm)',
                      background: 'var(--bg-elevated)',
                      border: '1px solid var(--border-subtle)',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                      <SeverityBadge severity={a.severity} />
                      <AlertStatusBadge status={a.status} />
                    </div>
                    <div style={{ fontWeight: 600, fontSize: '0.86rem' }}>{a.detectionType}</div>
                    <p style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', marginTop: 4 }}>
                      {a.description}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      )}

      {tab === 'health' && (
        <div className="page-stack">
          <div className="grid-3">
            <Card title="CPU Utilization" action={<Cpu size={16} color="var(--accent-cyan)" />}>
              <div className="mono" style={{ fontSize: '1.8rem', fontWeight: 700 }}>{device.cpuUsage}%</div>
            </Card>
            <Card title="Memory Utilization" action={<HardDrive size={16} color="var(--accent-gold)" />}>
              <div className="mono" style={{ fontSize: '1.8rem', fontWeight: 700 }}>{device.memoryUsage}%</div>
            </Card>
            <Card title="Disk Utilization" action={<HardDrive size={16} color="var(--status-success)" />}>
              <div className="mono" style={{ fontSize: '1.8rem', fontWeight: 700 }}>{device.diskUsage}%</div>
            </Card>
          </div>
          <Card title="60-Minute Resource Telemetry">
            <div style={{ height: 260 }}>
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={deviceTimeline}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(146,153,167,0.12)" />
                  <XAxis dataKey="slot" stroke="#9299A7" fontSize={11} />
                  <YAxis stroke="#9299A7" fontSize={11} domain={[0, 100]} unit="%" />
                  <Tooltip />
                  <Area type="monotone" dataKey="cpu" name="CPU %" stroke="#36C5F0" fill="rgba(54,197,240,0.2)" />
                  <Area type="monotone" dataKey="memory" name="Memory %" stroke="#D6B77A" fill="rgba(214,183,122,0.15)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </div>
      )}

      {tab === 'network' && (
        <Card
          title="Endpoint Network Throughput"
          subtitle={`Inbound ${device.inboundMbps} Mbps • Outbound ${device.outboundMbps} Mbps`}
          action={<Network size={16} color="var(--accent-cyan)" />}
        >
          <div style={{ height: 260 }}>
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={deviceTimeline}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(146,153,167,0.12)" />
                <XAxis dataKey="slot" stroke="#9299A7" fontSize={11} />
                <YAxis stroke="#9299A7" fontSize={11} unit=" Mb" />
                <Tooltip />
                <Area
                  type="monotone"
                  dataKey="throughput"
                  name="Total Mbps"
                  stroke="#36C5F0"
                  fill="rgba(54,197,240,0.25)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
          <div style={{ marginTop: 12, fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
            Current aggregate flow: <span className="mono">{formatMbps(device.networkUsageMbps)}</span> via{' '}
            <span className="mono">{device.switchId}</span>.
          </div>
        </Card>
      )}

      {tab === 'applications' && (
        <Card title="Authorized Application Telemetry">
          {deviceApps.length === 0 ? (
            <EmptyState
              title="No application sessions recorded"
              description="No application telemetry records exist for this endpoint in the current window."
            />
          ) : (
            <div className="table-scroll">
              <table className="netra-table">
                <thead>
                  <tr>
                    <th>Application</th>
                    <th>Process</th>
                    <th>Category</th>
                    <th>Duration</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {deviceApps.map((app) => (
                    <tr key={app.id}>
                      <td>{app.application}</td>
                      <td className="mono">{app.processName}</td>
                      <td>{app.category}</td>
                      <td className="mono">{formatDurationMinutes(app.durationMinutes)}</td>
                      <td>
                        <Badge tone={app.status === 'Running' ? 'success' : 'neutral'}>
                          {app.status}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      )}

      {tab === 'websites' && (
        <Card
          title="Domain Metadata Activity"
          subtitle="HTTPS encrypted payload limitation: DNS / TLS SNI metadata only"
        >
          {deviceWebs.length === 0 ? (
            <EmptyState
              title="No domain activity recorded"
              description="No DNS/SNI metadata entries exist for this workstation."
            />
          ) : (
            <div className="table-scroll">
              <table className="netra-table">
                <thead>
                  <tr>
                    <th>Domain</th>
                    <th>Category</th>
                    <th>Classification</th>
                    <th>Requests</th>
                    <th>Timestamp</th>
                  </tr>
                </thead>
                <tbody>
                  {deviceWebs.map((w) => (
                    <tr key={w.id}>
                      <td className="mono">{w.domain}</td>
                      <td>{w.category}</td>
                      <td>
                        <Badge
                          tone={
                            w.classification === 'Blocked'
                              ? 'critical'
                              : w.classification === 'Flagged'
                                ? 'warning'
                                : w.classification === 'Monitored'
                                  ? 'info'
                                  : 'success'
                          }
                        >
                          {w.classification}
                        </Badge>
                      </td>
                      <td className="mono">{w.requestCount}</td>
                      <td className="mono">{formatTimestamp(w.timestamp, dateFormat)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      )}

      {tab === 'events' && (
        <Card title="Endpoint Security Events">
          {deviceEvents.length === 0 ? (
            <EmptyState
              title="No security events"
              description="No centralized log entries match this workstation."
            />
          ) : (
            <div className="table-scroll">
              <table className="netra-table">
                <thead>
                  <tr>
                    <th>Event ID</th>
                    <th>Category</th>
                    <th>Severity</th>
                    <th>Description</th>
                    <th>Timestamp</th>
                  </tr>
                </thead>
                <tbody>
                  {deviceEvents.map((ev) => (
                    <tr key={ev.id}>
                      <td className="mono">{ev.id}</td>
                      <td>{ev.category}</td>
                      <td>
                        <SeverityBadge severity={ev.severity} />
                      </td>
                      <td>{ev.description}</td>
                      <td className="mono">{formatTimestamp(ev.timestamp, dateFormat)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      )}

      {tab === 'history' && (
        <Card title="Endpoint Audit History">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {device.history.map((h) => (
              <div
                key={h.id}
                style={{
                  padding: 12,
                  borderRadius: 'var(--radius-sm)',
                  background: 'var(--bg-elevated)',
                  border: '1px solid var(--border-subtle)',
                  display: 'flex',
                  justifyContent: 'space-between',
                  gap: 12,
                }}
              >
                <div>
                  <div style={{ fontWeight: 600, fontSize: '0.85rem' }}>{h.event}</div>
                  <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>{h.details}</div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div className="mono" style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                    {formatTimestamp(h.timestamp, dateFormat)}
                  </div>
                  <div style={{ fontSize: '0.74rem', color: 'var(--accent-gold)' }}>{h.actor}</div>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}
