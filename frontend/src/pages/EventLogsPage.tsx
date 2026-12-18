import { useMemo, useState } from 'react';
import { Download, Search } from 'lucide-react';
import { useNetraStore } from '@/stores/useNetraStore';
import type { SecurityEventLog } from '@/types/netra';
import { exportToCsv } from '@/utils/export';
import { formatTimestamp } from '@/utils/format';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge, SeverityBadge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { EmptyState } from '@/components/ui/EmptyState';

export default function EventLogsPage() {
  const events = useNetraStore((s) => s.events);
  const devices = useNetraStore((s) => s.devices);
  const dateFormat = useNetraStore((s) => s.settings.dateFormat);
  const addToast = useNetraStore((s) => s.addToast);

  const [query, setQuery] = useState('');
  const [deviceFilter, setDeviceFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [severityFilter, setSeverityFilter] = useState('all');
  const [dateFrom, setDateFrom] = useState('');
  const [sortOrder, setSortOrder] = useState<'desc' | 'asc'>('desc');
  const [page, setPage] = useState(1);
  const [selectedEvent, setSelectedEvent] = useState<SecurityEventLog | null>(null);

  const pageSize = 15;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return events
      .filter((ev) => {
        if (deviceFilter !== 'all' && ev.deviceId !== deviceFilter) return false;
        if (categoryFilter !== 'all' && ev.category !== categoryFilter) return false;
        if (severityFilter !== 'all' && ev.severity !== severityFilter) return false;
        if (dateFrom && ev.timestamp.slice(0, 10) < dateFrom) return false;
        if (!q) return true;
        return (
          ev.id.toLowerCase().includes(q) ||
          ev.deviceId.toLowerCase().includes(q) ||
          ev.description.toLowerCase().includes(q) ||
          ev.source.toLowerCase().includes(q)
        );
      })
      .sort((a, b) =>
        sortOrder === 'desc'
          ? b.timestamp.localeCompare(a.timestamp)
          : a.timestamp.localeCompare(b.timestamp),
      );
  }, [events, deviceFilter, categoryFilter, severityFilter, dateFrom, query, sortOrder]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const paged = filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  const taxonomySummary = useMemo(() => {
    const map = new Map<string, number>();
    events.forEach((e) => map.set(e.category, (map.get(e.category) ?? 0) + 1));
    return Array.from(map.entries());
  }, [events]);

  return (
    <div className="page-stack">
      <div className="page-header">
        <div>
          <h1 className="page-title">Centralized Event Logs</h1>
          <p className="page-subtitle">
            Unified telemetry log viewer with taxonomy classification, multi-attribute filters, and CSV export
          </p>
        </div>

        <Button
          variant="primary"
          onClick={() => {
            exportToCsv(filtered, 'netra-event-logs.csv');
            addToast({ title: `Exported ${filtered.length} event logs`, tone: 'success' });
          }}
        >
          <Download size={14} /> Export CSV
        </Button>
      </div>

      {/* Event Taxonomy Strip */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
        {taxonomySummary.map(([cat, count]) => (
          <button
            key={cat}
            type="button"
            className={`netra-btn netra-btn-sm ${categoryFilter === cat ? 'netra-btn-primary' : 'netra-btn-secondary'}`}
            onClick={() => {
              setCategoryFilter(categoryFilter === cat ? 'all' : cat);
              setPage(1);
            }}
          >
            {cat} <span className="mono">({count})</span>
          </button>
        ))}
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
            placeholder="Search Event ID, device, source, description..."
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(1);
            }}
          />
        </div>

        <select className="netra-select" value={deviceFilter} onChange={(e) => setDeviceFilter(e.target.value)}>
          <option value="all">All Devices</option>
          {devices.map((d) => (
            <option key={d.id} value={d.id}>{d.id}</option>
          ))}
        </select>

        <select className="netra-select" value={severityFilter} onChange={(e) => setSeverityFilter(e.target.value)}>
          <option value="all">All Severities</option>
          <option value="critical">Critical</option>
          <option value="high">High</option>
          <option value="medium">Medium</option>
          <option value="low">Low</option>
          <option value="info">Informational</option>
        </select>

        <input
          type="date"
          className="netra-input"
          value={dateFrom}
          onChange={(e) => setDateFrom(e.target.value)}
          aria-label="Filter from date"
        />

        <select
          className="netra-select"
          value={sortOrder}
          onChange={(e) => setSortOrder(e.target.value as 'desc' | 'asc')}
        >
          <option value="desc">Newest First</option>
          <option value="asc">Oldest First</option>
        </select>
      </div>

      <Card>
        {paged.length === 0 ? (
          <EmptyState
            title="No matching event logs"
            description="Clear or adjust filters to inspect centralized telemetry logs."
          />
        ) : (
          <>
            <div className="table-scroll">
              <table className="netra-table">
                <thead>
                  <tr>
                    <th>Timestamp</th>
                    <th>Event ID</th>
                    <th>Device</th>
                    <th>Category</th>
                    <th>Source</th>
                    <th>Severity</th>
                    <th>Description</th>
                  </tr>
                </thead>
                <tbody>
                  {paged.map((ev) => (
                    <tr key={ev.id} className="clickable" onClick={() => setSelectedEvent(ev)}>
                      <td className="mono" style={{ fontSize: '0.74rem', whiteSpace: 'nowrap' }}>
                        {formatTimestamp(ev.timestamp, dateFormat)}
                      </td>
                      <td className="mono" style={{ color: 'var(--accent-gold)' }}>{ev.id}</td>
                      <td className="mono">{ev.deviceId}</td>
                      <td>
                        <Badge tone="neutral">{ev.category}</Badge>
                      </td>
                      <td style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>{ev.source}</td>
                      <td>
                        <SeverityBadge severity={ev.severity} />
                      </td>
                      <td>{ev.description}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="netra-pagination">
              <span>
                Page {currentPage} of {totalPages} ({filtered.length} matching events)
              </span>
              <div style={{ display: 'flex', gap: 8 }}>
                <Button
                  size="sm"
                  variant="secondary"
                  disabled={currentPage <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  Prev
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
                  disabled={currentPage >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                >
                  Next
                </Button>
              </div>
            </div>
          </>
        )}
      </Card>

      <Modal
        open={Boolean(selectedEvent)}
        onClose={() => setSelectedEvent(null)}
        title={selectedEvent ? `Event Detail — ${selectedEvent.id}` : 'Event Detail'}
        subtitle={selectedEvent ? `${selectedEvent.deviceId} • ${selectedEvent.category}` : undefined}
      >
        {selectedEvent && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ display: 'flex', gap: 8 }}>
              <SeverityBadge severity={selectedEvent.severity} />
              <Badge tone="info">{selectedEvent.source}</Badge>
            </div>
            <p style={{ fontSize: '0.88rem' }}>{selectedEvent.description}</p>
            <div
              className="mono"
              style={{
                padding: 12,
                borderRadius: 'var(--radius-sm)',
                background: 'var(--bg-input)',
                border: '1px solid var(--border-subtle)',
                fontSize: '0.78rem',
                whiteSpace: 'pre-wrap',
              }}
            >
              {JSON.stringify(
                {
                  id: selectedEvent.id,
                  timestamp: selectedEvent.timestamp,
                  deviceId: selectedEvent.deviceId,
                  hostname: selectedEvent.hostname,
                  category: selectedEvent.category,
                  metadata: selectedEvent.metadata ?? {},
                },
                null,
                2,
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
