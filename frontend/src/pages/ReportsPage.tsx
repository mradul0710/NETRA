import { useMemo, useState } from 'react';
import { Download, FileJson, Printer } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useNetraStore } from '@/stores/useNetraStore';
import { exportToCsv, exportToJson } from '@/utils/export';
import { formatMbps } from '@/utils/format';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';

type ReportKind =
  | 'endpoint-health'
  | 'device-availability'
  | 'network-traffic'
  | 'security-incident'
  | 'application-activity'
  | 'website-activity'
  | 'threat-summary'
  | 'lab-infrastructure';

const REPORT_TYPES: Array<{ id: ReportKind; label: string; desc: string }> = [
  { id: 'endpoint-health', label: 'Endpoint Health Report', desc: 'CPU, memory, and security posture across registered workstations' },
  { id: 'device-availability', label: 'Device Availability Report', desc: 'Online, degraded, and offline distribution across lab rows' },
  { id: 'network-traffic', label: 'Network Traffic Report', desc: 'Ingress, egress, protocol share, and anomaly timeline' },
  { id: 'security-incident', label: 'Security Incident Report', desc: 'Alert status breakdown, open incidents, and analyst triage notes' },
  { id: 'application-activity', label: 'Application Activity Report', desc: 'Authorized software runtime and process distribution' },
  { id: 'website-activity', label: 'Website Activity Report', desc: 'Domain metadata classification (DNS/TLS SNI only)' },
  { id: 'threat-summary', label: 'Threat Summary Report', desc: 'Correlated indicators and high-risk endpoints' },
  { id: 'lab-infrastructure', label: 'Laboratory Infrastructure Report', desc: 'Switch, VLAN, and row capacity overview' },
];

export default function ReportsPage() {
  const devices = useNetraStore((s) => s.devices);
  const alerts = useNetraStore((s) => s.alerts);
  const metrics = useNetraStore((s) => s.metrics);
  const applications = useNetraStore((s) => s.applications);
  const websites = useNetraStore((s) => s.websites);
  const indicators = useNetraStore((s) => s.threatIndicators);
  const settings = useNetraStore((s) => s.settings);
  const dataMode = useNetraStore((s) => s.dataMode);
  const addToast = useNetraStore((s) => s.addToast);

  const [reportType, setReportType] = useState<ReportKind>('endpoint-health');
  const [deviceScope, setDeviceScope] = useState('all');
  const [reportDate, setReportDate] = useState(() => new Date().toISOString().slice(0, 10));

  const scopedDevices = useMemo(
    () => (deviceScope === 'all' ? devices : devices.filter((d) => d.id === deviceScope)),
    [devices, deviceScope],
  );

  const reportPayload = useMemo(() => {
    switch (reportType) {
      case 'endpoint-health':
        return scopedDevices.map((d) => ({
          device_id: d.id,
          status: d.status,
          security_health: d.securityHealth,
          cpu_pct: d.cpuUsage,
          memory_pct: d.memoryUsage,
          disk_pct: d.diskUsage,
        }));
      case 'device-availability':
        return scopedDevices.map((d) => ({
          device_id: d.id,
          row: d.labPosition.row,
          seat: d.labPosition.seat,
          status: d.status,
          uptime_hours: d.uptimeHours,
          last_seen: d.lastSeen,
        }));
      case 'network-traffic':
        return metrics.map((m) => ({
          timestamp: m.timestamp,
          inbound_mbps: m.inboundMbps,
          outbound_mbps: m.outboundMbps,
          total_mbps: m.totalMbps,
          active_connections: m.activeConnections,
        }));
      case 'security-incident':
        return alerts
          .filter((a) => (deviceScope === 'all' ? true : a.deviceId === deviceScope))
          .map((a) => ({
            alert_id: a.id,
            device_id: a.deviceId,
            detection: a.detectionType,
            severity: a.severity,
            status: a.status,
            analyst: a.assignedAnalyst,
            timestamp: a.timestamp,
          }));
      case 'application-activity':
        return applications
          .filter((a) => (deviceScope === 'all' ? true : a.deviceId === deviceScope))
          .map((a) => ({
            device_id: a.deviceId,
            application: a.application,
            process: a.processName,
            duration_min: a.durationMinutes,
            status: a.status,
          }));
      case 'website-activity':
        return websites
          .filter((w) => (deviceScope === 'all' ? true : w.deviceId === deviceScope))
          .map((w) => ({
            device_id: w.deviceId,
            domain: w.domain,
            category: w.category,
            classification: w.classification,
            requests: w.requestCount,
          }));
      case 'threat-summary':
        return indicators.map((i) => ({
          ioc_id: i.id,
          indicator: i.indicator,
          type: i.type,
          reputation: i.reputation,
          confidence: i.confidence,
          devices: i.affectedDevices.join(';'),
        }));
      case 'lab-infrastructure':
        return ['A', 'B', 'C', 'D', 'E'].map((row) => {
          const rowDevs = devices.filter((d) => d.labPosition.row === row);
          return {
            row,
            total_seats: rowDevs.length,
            online: rowDevs.filter((d) => d.status === 'online').length,
            degraded: rowDevs.filter((d) => d.status === 'degraded').length,
            offline: rowDevs.filter((d) => d.status === 'offline').length,
            switch: row <= 'C' ? 'SW-LAB-A' : 'SW-LAB-B',
          };
        });
    }
  }, [reportType, scopedDevices, metrics, alerts, applications, websites, indicators, devices, deviceScope]);

  const chartData = useMemo(() => {
    const byRow = ['A', 'B', 'C', 'D', 'E'].map((row) => {
      const list = scopedDevices.filter((d) => d.labPosition.row === row);
      return {
        name: `Row ${row}`,
        online: list.filter((d) => d.status === 'online').length,
        issues: list.filter((d) => d.status !== 'online').length,
      };
    });
    return byRow;
  }, [scopedDevices]);

  const activeMeta = REPORT_TYPES.find((r) => r.id === reportType)!;
  const latestMetric = metrics[metrics.length - 1];

  return (
    <div className="page-stack">
      <div className="page-header no-print">
        <div>
          <h1 className="page-title">Reports &amp; Analytics</h1>
          <p className="page-subtitle">
            Generate structured SOC reports from live or demo store telemetry with CSV, JSON, and print export
          </p>
        </div>

        <div className="page-actions">
          <Button
            variant="secondary"
            onClick={() => {
              exportToJson(
                {
                  generatedAt: new Date().toISOString(),
                  reportDate,
                  reportType,
                  dataMode,
                  organization: settings.organization,
                  laboratory: settings.labName,
                  rows: reportPayload,
                },
                `netra-${reportType}-${reportDate}.json`,
              );
              addToast({ title: 'Report exported as JSON', tone: 'success' });
            }}
          >
            <FileJson size={14} /> Export JSON
          </Button>
          <Button
            variant="primary"
            onClick={() => {
              exportToCsv([...reportPayload], `netra-${reportType}-${reportDate}.csv`);
              addToast({ title: 'Report exported as CSV', tone: 'success' });
            }}
          >
            <Download size={14} /> Export CSV
          </Button>
          <Button variant="cyan" onClick={() => window.print()}>
            <Printer size={14} /> Print Report
          </Button>
        </div>
      </div>

      <div className="filter-bar no-print">
        <select
          className="netra-select"
          value={reportType}
          onChange={(e) => setReportType(e.target.value as ReportKind)}
          aria-label="Select report template"
        >
          {REPORT_TYPES.map((rt) => (
            <option key={rt.id} value={rt.id}>
              {rt.label}
            </option>
          ))}
        </select>

        <select
          className="netra-select"
          value={deviceScope}
          onChange={(e) => setDeviceScope(e.target.value)}
          aria-label="Filter report device scope"
        >
          <option value="all">All Laboratory Endpoints</option>
          {devices.map((d) => (
            <option key={d.id} value={d.id}>
              {d.id}
            </option>
          ))}
        </select>

        <input
          type="date"
          className="netra-input"
          value={reportDate}
          onChange={(e) => setReportDate(e.target.value)}
          aria-label="Report date"
        />
      </div>

      {/* Printable Preview */}
      <Card
        title={activeMeta.label}
        subtitle={`${settings.organization} • ${settings.labName} • Report Date: ${reportDate}`}
        action={
          <Badge tone={dataMode === 'demo' ? 'gold' : 'info'}>
            {dataMode === 'demo' ? 'SIMULATED DATA' : 'VERIFIED API DATA'}
          </Badge>
        }
      >
        <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', marginBottom: 16 }}>
          {activeMeta.desc}
        </p>

        <div className="grid-kpi" style={{ marginBottom: 18 }}>
          <div style={{ padding: 12, borderRadius: 8, background: 'var(--bg-elevated)' }}>
            <div style={{ fontSize: '0.73rem', color: 'var(--text-muted)' }}>Scoped Endpoints</div>
            <div className="mono" style={{ fontSize: '1.3rem', fontWeight: 700 }}>{scopedDevices.length}</div>
          </div>
          <div style={{ padding: 12, borderRadius: 8, background: 'var(--bg-elevated)' }}>
            <div style={{ fontSize: '0.73rem', color: 'var(--text-muted)' }}>Open Alerts</div>
            <div className="mono" style={{ fontSize: '1.3rem', fontWeight: 700 }}>
              {alerts.filter((a) => a.status === 'New' || a.status === 'Investigating').length}
            </div>
          </div>
          <div style={{ padding: 12, borderRadius: 8, background: 'var(--bg-elevated)' }}>
            <div style={{ fontSize: '0.73rem', color: 'var(--text-muted)' }}>Latest Throughput</div>
            <div className="mono" style={{ fontSize: '1.3rem', fontWeight: 700 }}>
              {formatMbps(latestMetric?.totalMbps ?? 0)}
            </div>
          </div>
          <div style={{ padding: 12, borderRadius: 8, background: 'var(--bg-elevated)' }}>
            <div style={{ fontSize: '0.73rem', color: 'var(--text-muted)' }}>Rows Included</div>
            <div className="mono" style={{ fontSize: '1.3rem', fontWeight: 700 }}>{reportPayload.length}</div>
          </div>
        </div>

        <div style={{ height: 220, marginBottom: 18 }}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(146,153,167,0.12)" />
              <XAxis dataKey="name" stroke="#9299A7" fontSize={11} />
              <YAxis stroke="#9299A7" fontSize={11} />
              <Tooltip />
              <Bar dataKey="online" name="Online" fill="#35C98A" radius={[4, 4, 0, 0]} />
              <Bar dataKey="issues" name="Degraded/Offline" fill="#E8AA48" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="table-scroll">
          <table className="netra-table">
            <thead>
              <tr>
                {reportPayload[0] &&
                  Object.keys(reportPayload[0]).map((col) => <th key={col}>{col.replace(/_/g, ' ')}</th>)}
              </tr>
            </thead>
            <tbody>
              {reportPayload.slice(0, 20).map((row, idx) => (
                <tr key={idx}>
                  {Object.values(row).map((val, cIdx) => (
                    <td key={cIdx} className="mono" style={{ fontSize: '0.78rem' }}>
                      {String(val)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
