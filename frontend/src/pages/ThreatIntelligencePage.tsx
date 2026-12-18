import { useMemo, useState } from 'react';
import { Download, Radar, Search, ShieldCheck } from 'lucide-react';
import { useNetraStore } from '@/stores/useNetraStore';
import { exportToCsv } from '@/utils/export';
import { formatTimestamp } from '@/utils/format';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { EmptyState } from '@/components/ui/EmptyState';

export default function ThreatIntelligencePage() {
  const indicators = useNetraStore((s) => s.threatIndicators);
  const alerts = useNetraStore((s) => s.alerts);
  const dateFormat = useNetraStore((s) => s.settings.dateFormat);
  const addToast = useNetraStore((s) => s.addToast);

  const [query, setQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [repFilter, setRepFilter] = useState('all');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return indicators.filter((ind) => {
      if (typeFilter !== 'all' && ind.type !== typeFilter) return false;
      if (repFilter !== 'all' && ind.reputation !== repFilter) return false;
      if (!q) return true;
      return (
        ind.indicator.toLowerCase().includes(q) ||
        ind.category.toLowerCase().includes(q) ||
        ind.source.toLowerCase().includes(q)
      );
    });
  }, [indicators, typeFilter, repFilter, query]);

  const correlatedCount = useMemo(
    () => alerts.filter((a) => Boolean(a.sourceIndicator)).length,
    [alerts],
  );

  return (
    <div className="page-stack">
      <div className="page-header">
        <div>
          <div style={{ marginBottom: 4 }}>
            <Badge tone="gold" dot>DOCUMENTED DEMO INDICATORS (NO LIVE EXTERNAL FEED)</Badge>
          </div>
          <h1 className="page-title">Threat Intelligence</h1>
          <p className="page-subtitle">
            Suspicious IP/domain indicators (RFC 5737 / RFC 2606 safe demo spaces), alert correlations, and feed readiness
          </p>
        </div>

        <Button
          variant="primary"
          onClick={() => {
            exportToCsv(filtered, 'netra-threat-indicators.csv');
            addToast({ title: `Exported ${filtered.length} threat indicators`, tone: 'success' });
          }}
        >
          <Download size={14} /> Export IOCs CSV
        </Button>
      </div>

      <div className="grid-3">
        <Card title="Tracked Indicators" action={<Radar size={16} color="var(--accent-cyan)" />}>
          <div className="mono" style={{ fontSize: '1.65rem', fontWeight: 700 }}>{indicators.length}</div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>RFC-reserved demo IOCs</div>
        </Card>
        <Card title="Correlated Alerts" action={<ShieldCheck size={16} color="var(--status-warning)" />}>
          <div className="mono" style={{ fontSize: '1.65rem', fontWeight: 700 }}>{correlatedCount}</div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Matched against lab telemetry</div>
        </Card>
        <Card title="External Feed Connector">
          <Badge tone="neutral">NOT CONNECTED</Badge>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: 8 }}>
            Ready for MISP / AlienVault OTX / AbuseIPDB API key in backend configuration
          </div>
        </Card>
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
            placeholder="Search IP, domain, category, or source..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>

        <select className="netra-select" value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)}>
          <option value="all">All Indicator Types</option>
          <option value="Domain">Domain</option>
          <option value="IPv4">IPv4</option>
        </select>

        <select className="netra-select" value={repFilter} onChange={(e) => setRepFilter(e.target.value)}>
          <option value="all">All Reputations</option>
          <option value="Malicious">Malicious</option>
          <option value="Suspicious">Suspicious</option>
          <option value="Watchlist">Watchlist</option>
        </select>
      </div>

      <Card title={`Threat Indicator Matrix (${filtered.length})`}>
        {filtered.length === 0 ? (
          <EmptyState
            title="No matching indicators"
            description="Adjust search or reputation filters."
          />
        ) : (
          <div className="table-scroll">
            <table className="netra-table">
              <thead>
                <tr>
                  <th>Indicator</th>
                  <th>Type</th>
                  <th>Reputation</th>
                  <th>Confidence</th>
                  <th>Category</th>
                  <th>Correlated Devices</th>
                  <th>Source</th>
                  <th>Last Seen</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((ind) => (
                  <tr key={ind.id}>
                    <td className="mono" style={{ color: 'var(--accent-gold)', fontWeight: 600 }}>
                      {ind.indicator}
                    </td>
                    <td>{ind.type}</td>
                    <td>
                      <Badge
                        tone={
                          ind.reputation === 'Malicious'
                            ? 'critical'
                            : ind.reputation === 'Suspicious'
                              ? 'warning'
                              : 'info'
                        }
                        dot
                      >
                        {ind.reputation}
                      </Badge>
                    </td>
                    <td className="mono">{ind.confidence}%</td>
                    <td>{ind.category}</td>
                    <td className="mono">{ind.affectedDevices.join(', ') || 'None'}</td>
                    <td style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>{ind.source}</td>
                    <td className="mono" style={{ fontSize: '0.74rem' }}>
                      {formatTimestamp(ind.lastSeen, dateFormat)}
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
