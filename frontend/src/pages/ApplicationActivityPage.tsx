import { useMemo, useState } from 'react';
import { Download, Search } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useNetraStore } from '@/stores/useNetraStore';
import { exportToCsv } from '@/utils/export';
import { formatDurationMinutes, formatTimestamp } from '@/utils/format';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { EmptyState } from '@/components/ui/EmptyState';

export default function ApplicationActivityPage() {
  const applications = useNetraStore((s) => s.applications);
  const devices = useNetraStore((s) => s.devices);
  const dateFormat = useNetraStore((s) => s.settings.dateFormat);
  const addToast = useNetraStore((s) => s.addToast);

  const [query, setQuery] = useState('');
  const [deviceFilter, setDeviceFilter] = useState('all');
  const [appFilter, setAppFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'Running' | 'Stopped'>('all');

  const uniqueApps = useMemo(
    () => Array.from(new Set(applications.map((a) => a.application))).sort(),
    [applications],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return applications.filter((a) => {
      if (deviceFilter !== 'all' && a.deviceId !== deviceFilter) return false;
      if (appFilter !== 'all' && a.application !== appFilter) return false;
      if (statusFilter !== 'all' && a.status !== statusFilter) return false;
      if (!q) return true;
      return (
        a.application.toLowerCase().includes(q) ||
        a.processName.toLowerCase().includes(q) ||
        a.deviceId.toLowerCase().includes(q)
      );
    });
  }, [applications, deviceFilter, appFilter, statusFilter, query]);

  const frequentChartData = useMemo(() => {
    const map = new Map<string, { name: string; sessions: number; totalMinutes: number }>();
    filtered.forEach((a) => {
      const existing = map.get(a.application) ?? { name: a.application, sessions: 0, totalMinutes: 0 };
      existing.sessions += 1;
      existing.totalMinutes += a.durationMinutes;
      map.set(a.application, existing);
    });
    return Array.from(map.values()).sort((a, b) => b.totalMinutes - a.totalMinutes).slice(0, 8);
  }, [filtered]);

  return (
    <div className="page-stack">
      <div className="page-header">
        <div>
          <h1 className="page-title">Application Activity</h1>
          <p className="page-subtitle">
            Authorized process telemetry across institutional laboratory endpoints (no keylogging or private content capture)
          </p>
        </div>

        <Button
          variant="primary"
          onClick={() => {
            exportToCsv(filtered, 'netra-application-activity.csv');
            addToast({ title: `Exported ${filtered.length} application records`, tone: 'success' });
          }}
        >
          <Download size={14} /> Export CSV
        </Button>
      </div>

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
            placeholder="Search application, process, or device..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>

        <select className="netra-select" value={deviceFilter} onChange={(e) => setDeviceFilter(e.target.value)}>
          <option value="all">All Devices</option>
          {devices.map((d) => (
            <option key={d.id} value={d.id}>{d.id}</option>
          ))}
        </select>

        <select className="netra-select" value={appFilter} onChange={(e) => setAppFilter(e.target.value)}>
          <option value="all">All Applications</option>
          {uniqueApps.map((app) => (
            <option key={app} value={app}>{app}</option>
          ))}
        </select>

        <select
          className="netra-select"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
        >
          <option value="all">Running &amp; Stopped</option>
          <option value="Running">Running Only</option>
          <option value="Stopped">Stopped Only</option>
        </select>
      </div>

      <div className="grid-asymmetric">
        <Card title="Frequently Used Applications (Minutes)" subtitle="Cumulative active runtime across filtered sessions">
          <div style={{ height: 260 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={frequentChartData} layout="vertical" margin={{ left: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(146,153,167,0.12)" />
                <XAxis type="number" stroke="#9299A7" fontSize={11} unit="m" />
                <YAxis dataKey="name" type="category" stroke="#9299A7" fontSize={11} width={130} />
                <Tooltip />
                <Bar dataKey="totalMinutes" name="Total Minutes" fill="#D6B77A" radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card title="Active Process Summary" subtitle="Operational breakdown">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {frequentChartData.slice(0, 5).map((item) => (
              <div
                key={item.name}
                style={{
                  padding: '10px 12px',
                  borderRadius: 'var(--radius-sm)',
                  background: 'var(--bg-elevated)',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}
              >
                <div>
                  <div style={{ fontWeight: 600, fontSize: '0.84rem' }}>{item.name}</div>
                  <div style={{ fontSize: '0.74rem', color: 'var(--text-secondary)' }}>
                    {item.sessions} tracked sessions
                  </div>
                </div>
                <span className="mono" style={{ color: 'var(--accent-cyan)', fontWeight: 600 }}>
                  {formatDurationMinutes(item.totalMinutes)}
                </span>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <Card title={`Application Telemetry Records (${filtered.length})`}>
        {filtered.length === 0 ? (
          <EmptyState
            title="No matching application telemetry"
            description="Adjust filters to view authorized process records."
          />
        ) : (
          <div className="table-scroll">
            <table className="netra-table">
              <thead>
                <tr>
                  <th>Device</th>
                  <th>Application</th>
                  <th>Process</th>
                  <th>Category</th>
                  <th>Start Time</th>
                  <th>End Time</th>
                  <th>Duration</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((a) => (
                  <tr key={a.id}>
                    <td className="mono" style={{ color: 'var(--accent-gold)' }}>{a.deviceId}</td>
                    <td style={{ fontWeight: 500 }}>{a.application}</td>
                    <td className="mono">{a.processName}</td>
                    <td>
                      <Badge tone={a.category === 'Unverified' ? 'warning' : 'neutral'}>
                        {a.category}
                      </Badge>
                    </td>
                    <td className="mono" style={{ fontSize: '0.74rem' }}>
                      {formatTimestamp(a.startTime, dateFormat)}
                    </td>
                    <td className="mono" style={{ fontSize: '0.74rem' }}>
                      {a.endTime ? formatTimestamp(a.endTime, dateFormat) : 'Active'}
                    </td>
                    <td className="mono">{formatDurationMinutes(a.durationMinutes)}</td>
                    <td>
                      <Badge tone={a.status === 'Running' ? 'success' : 'neutral'} dot>
                        {a.status}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
