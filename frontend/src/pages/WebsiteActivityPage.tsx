import { useMemo, useState } from 'react';
import { Download, Lock, Search } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useNetraStore } from '@/stores/useNetraStore';
import { exportToCsv } from '@/utils/export';
import { formatDurationMinutes, formatTimestamp } from '@/utils/format';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { EmptyState } from '@/components/ui/EmptyState';

const CATEGORY_COLORS: Record<string, string> = {
  Educational: '#35C98A',
  Productivity: '#36C5F0',
  'Social Media': '#D6B77A',
  Entertainment: '#E8AA48',
  Unknown: '#9299A7',
  Suspicious: '#F05B64',
};

export default function WebsiteActivityPage() {
  const websites = useNetraStore((s) => s.websites);
  const devices = useNetraStore((s) => s.devices);
  const dateFormat = useNetraStore((s) => s.settings.dateFormat);
  const addToast = useNetraStore((s) => s.addToast);

  const [query, setQuery] = useState('');
  const [deviceFilter, setDeviceFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return websites.filter((w) => {
      if (deviceFilter !== 'all' && w.deviceId !== deviceFilter) return false;
      if (categoryFilter !== 'all' && w.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        w.domain.toLowerCase().includes(q) ||
        w.deviceId.toLowerCase().includes(q) ||
        w.classification.toLowerCase().includes(q)
      );
    });
  }, [websites, deviceFilter, categoryFilter, query]);

  const categoryStats = useMemo(() => {
    const counts = new Map<string, number>();
    filtered.forEach((w) => counts.set(w.category, (counts.get(w.category) ?? 0) + 1));
    return Array.from(counts.entries()).map(([category, count]) => ({
      category,
      count,
      color: CATEGORY_COLORS[category] ?? '#9299A7',
    }));
  }, [filtered]);

  const domainTop = useMemo(() => {
    const map = new Map<string, { domain: string; requests: number; category: string }>();
    filtered.forEach((w) => {
      const cur = map.get(w.domain) ?? { domain: w.domain, requests: 0, category: w.category };
      cur.requests += w.requestCount;
      map.set(w.domain, cur);
    });
    return Array.from(map.values()).sort((a, b) => b.requests - a.requests).slice(0, 6);
  }, [filtered]);

  return (
    <div className="page-stack">
      <div className="page-header">
        <div>
          <h1 className="page-title">Website &amp; Domain Activity</h1>
          <p className="page-subtitle">
            DNS and TLS SNI domain metadata analytics for authorized laboratory endpoints
          </p>
        </div>

        <Button
          variant="primary"
          onClick={() => {
            exportToCsv(filtered, 'netra-website-activity.csv');
            addToast({ title: `Exported ${filtered.length} domain metadata rows`, tone: 'success' });
          }}
        >
          <Download size={14} /> Export CSV
        </Button>
      </div>

      {/* Explicit HTTPS Limitation Banner */}
      <div
        style={{
          padding: '12px 16px',
          borderRadius: 'var(--radius-md)',
          background: 'var(--accent-cyan-soft)',
          border: '1px solid var(--accent-cyan-border)',
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          fontSize: '0.82rem',
        }}
      >
        <Lock size={16} color="var(--accent-cyan)" style={{ flexShrink: 0 }} />
        <span>
          <strong>HTTPS Privacy &amp; Telemetry Boundary:</strong> Encrypted TLS sessions only expose destination
          domain metadata (DNS query &amp; TLS SNI). Full URL paths, query strings, and page payloads are{' '}
          <strong>not inspected or decrypted</strong>.
        </span>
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
            placeholder="Search domain, device ID, or classification..."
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

        <select className="netra-select" value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)}>
          <option value="all">All Categories</option>
          <option value="Educational">Educational</option>
          <option value="Productivity">Productivity</option>
          <option value="Social Media">Social Media</option>
          <option value="Entertainment">Entertainment</option>
          <option value="Unknown">Unknown</option>
          <option value="Suspicious">Suspicious</option>
        </select>
      </div>

      <div className="grid-asymmetric">
        <Card title="Domain Categories Breakdown" subtitle="Event volume by policy category">
          <div style={{ height: 240 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={categoryStats}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(146,153,167,0.12)" />
                <XAxis dataKey="category" stroke="#9299A7" fontSize={11} />
                <YAxis stroke="#9299A7" fontSize={11} />
                <Tooltip />
                <Bar dataKey="count" name="Sessions" radius={[6, 6, 0, 0]}>
                  {categoryStats.map((entry) => (
                    <Cell key={entry.category} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card title="Top Queried Domains" subtitle="Aggregate DNS/TLS SNI requests">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
            {domainTop.map((d) => (
              <div
                key={d.domain}
                style={{
                  padding: '9px 12px',
                  borderRadius: 'var(--radius-sm)',
                  background: 'var(--bg-elevated)',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}
              >
                <div>
                  <div className="mono" style={{ fontSize: '0.83rem', fontWeight: 600 }}>{d.domain}</div>
                  <div style={{ fontSize: '0.73rem', color: 'var(--text-secondary)' }}>{d.category}</div>
                </div>
                <span className="mono" style={{ color: 'var(--accent-gold)', fontWeight: 600 }}>
                  {d.requests} reqs
                </span>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <Card title={`Domain Telemetry Log (${filtered.length})`}>
        {filtered.length === 0 ? (
          <EmptyState
            title="No matching domain metadata"
            description="Adjust search or category filters to view domain telemetry."
          />
        ) : (
          <div className="table-scroll">
            <table className="netra-table">
              <thead>
                <tr>
                  <th>Device</th>
                  <th>Domain (SNI/DNS)</th>
                  <th>Category</th>
                  <th>Classification</th>
                  <th>Duration</th>
                  <th>Requests</th>
                  <th>Timestamp</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((w) => (
                  <tr key={w.id}>
                    <td className="mono" style={{ color: 'var(--accent-cyan)' }}>{w.deviceId}</td>
                    <td className="mono" style={{ fontWeight: 500 }}>{w.domain}</td>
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
                    <td className="mono">{formatDurationMinutes(w.durationMinutes)}</td>
                    <td className="mono">{w.requestCount}</td>
                    <td className="mono" style={{ fontSize: '0.74rem' }}>
                      {formatTimestamp(w.timestamp, dateFormat)}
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
