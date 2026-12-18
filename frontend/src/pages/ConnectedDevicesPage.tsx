import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowUpDown, Download, RefreshCw, Search } from 'lucide-react';
import { useNetraStore } from '@/stores/useNetraStore';
import { exportToCsv } from '@/utils/export';
import { formatMbps, formatTimestamp } from '@/utils/format';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge, DeviceStatusBadge, HealthBadge } from '@/components/ui/Badge';
import { EmptyState } from '@/components/ui/EmptyState';

type SortField = 'id' | 'cpuUsage' | 'memoryUsage' | 'networkUsageMbps' | 'alertCount' | 'lastSeen';

export default function ConnectedDevicesPage() {
  const navigate = useNavigate();
  const devices = useNetraStore((s) => s.devices);
  const dateFormat = useNetraStore((s) => s.settings.dateFormat);
  const tickSimulation = useNetraStore((s) => s.tickSimulation);
  const dataMode = useNetraStore((s) => s.dataMode);
  const addToast = useNetraStore((s) => s.addToast);

  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'online' | 'degraded' | 'offline'>('all');
  const [healthFilter, setHealthFilter] = useState<'all' | 'healthy' | 'warning' | 'critical' | 'offline'>('all');
  const [sortField, setSortField] = useState<SortField>('id');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(15);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return devices
      .filter((d) => {
        if (statusFilter !== 'all' && d.status !== statusFilter) return false;
        if (healthFilter !== 'all' && d.securityHealth !== healthFilter) return false;
        if (!q) return true;
        return (
          d.id.toLowerCase().includes(q) ||
          d.hostname.toLowerCase().includes(q) ||
          d.ipAddress.toLowerCase().includes(q) ||
          d.macAddress.toLowerCase().includes(q) ||
          d.os.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        const av = a[sortField];
        const bv = b[sortField];
        const cmp = typeof av === 'number' && typeof bv === 'number'
          ? av - bv
          : String(av).localeCompare(String(bv));
        return sortDir === 'asc' ? cmp : -cmp;
      });
  }, [devices, query, statusFilter, healthFilter, sortField, sortDir]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const paged = useMemo(
    () => filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize),
    [filtered, currentPage, pageSize],
  );

  const toggleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortDir('desc');
    }
  };

  const toggleSelectAllPage = () => {
    const allSelected = paged.every((d) => selectedIds.has(d.id));
    const next = new Set(selectedIds);
    paged.forEach((d) => {
      if (allSelected) next.delete(d.id);
      else next.add(d.id);
    });
    setSelectedIds(next);
  };

  const toggleRow = (id: string) => {
    const next = new Set(selectedIds);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setSelectedIds(next);
  };

  const handleExportCsv = () => {
    const target =
      selectedIds.size > 0 ? filtered.filter((d) => selectedIds.has(d.id)) : filtered;
    exportToCsv(
      target.map((d) => ({
        device_id: d.id,
        hostname: d.hostname,
        ip_address: d.ipAddress,
        mac_address: d.macAddress,
        os: d.os,
        status: d.status,
        security_health: d.securityHealth,
        cpu_pct: d.cpuUsage,
        memory_pct: d.memoryUsage,
        network_mbps: d.networkUsageMbps,
        active_alerts: d.alertCount,
        row: d.labPosition.row,
        seat: d.labPosition.seat,
        last_seen: d.lastSeen,
        source: d.source,
      })),
      'netra-connected-devices.csv',
    );
    addToast({
      title: `Exported ${target.length} endpoint records to CSV`,
      tone: 'success',
    });
  };

  return (
    <div className="page-stack">
      <div className="page-header">
        <div>
          <h1 className="page-title">Connected Devices</h1>
          <p className="page-subtitle">
            Authorized endpoint inventory ({devices.length} registered workstations •{' '}
            {dataMode === 'demo' ? 'Demo Telemetry' : 'Backend API'})
          </p>
        </div>

        <div className="page-actions">
          <Button
            variant="secondary"
            onClick={() => {
              tickSimulation();
              addToast({ title: 'Endpoint telemetry refreshed', tone: 'info' });
            }}
          >
            <RefreshCw size={14} /> Refresh
          </Button>
          <Button variant="primary" onClick={handleExportCsv}>
            <Download size={14} /> Export CSV {selectedIds.size > 0 ? `(${selectedIds.size})` : ''}
          </Button>
        </div>
      </div>

      <div className="filter-bar">
        <div style={{ position: 'relative', flex: '1 1 260px' }}>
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
            placeholder="Search Device ID, hostname, IP, MAC, or OS..."
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(1);
            }}
          />
        </div>

        <select
          className="netra-select"
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value as typeof statusFilter);
            setPage(1);
          }}
          aria-label="Filter connection status"
        >
          <option value="all">All Connection States</option>
          <option value="online">Online</option>
          <option value="degraded">Degraded</option>
          <option value="offline">Offline</option>
        </select>

        <select
          className="netra-select"
          value={healthFilter}
          onChange={(e) => {
            setHealthFilter(e.target.value as typeof healthFilter);
            setPage(1);
          }}
          aria-label="Filter security health"
        >
          <option value="all">All Health States</option>
          <option value="healthy">Healthy</option>
          <option value="warning">Warning</option>
          <option value="critical">Critical</option>
          <option value="offline">Offline</option>
        </select>

        {selectedIds.size > 0 && (
          <Badge tone="gold">
            {selectedIds.size} selected
            <button
              type="button"
              onClick={() => setSelectedIds(new Set())}
              style={{
                background: 'transparent',
                border: 'none',
                color: 'inherit',
                marginLeft: 6,
                textDecoration: 'underline',
                fontSize: '0.7rem',
              }}
            >
              Clear
            </button>
          </Badge>
        )}
      </div>

      <Card>
        {paged.length === 0 ? (
          <EmptyState
            title="No matching endpoints"
            description="Adjust your search query or status filters to view lab workstations."
            action={
              <Button
                variant="secondary"
                onClick={() => {
                  setQuery('');
                  setStatusFilter('all');
                  setHealthFilter('all');
                }}
              >
                Reset Filters
              </Button>
            }
          />
        ) : (
          <>
            <div className="table-scroll">
              <table className="netra-table">
                <thead>
                  <tr>
                    <th style={{ width: 38 }}>
                      <input
                        type="checkbox"
                        checked={paged.length > 0 && paged.every((d) => selectedIds.has(d.id))}
                        onChange={toggleSelectAllPage}
                        aria-label="Select all devices on current page"
                      />
                    </th>
                    <th>
                      <button
                        type="button"
                        onClick={() => toggleSort('id')}
                        style={{ background: 'none', border: 'none', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: 4 }}
                      >
                        DEVICE <ArrowUpDown size={12} />
                      </button>
                    </th>
                    <th>IP / MAC</th>
                    <th>OS</th>
                    <th>STATUS</th>
                    <th>HEALTH</th>
                    <th>
                      <button
                        type="button"
                        onClick={() => toggleSort('cpuUsage')}
                        style={{ background: 'none', border: 'none', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: 4 }}
                      >
                        CPU <ArrowUpDown size={12} />
                      </button>
                    </th>
                    <th>
                      <button
                        type="button"
                        onClick={() => toggleSort('memoryUsage')}
                        style={{ background: 'none', border: 'none', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: 4 }}
                      >
                        MEM <ArrowUpDown size={12} />
                      </button>
                    </th>
                    <th>
                      <button
                        type="button"
                        onClick={() => toggleSort('networkUsageMbps')}
                        style={{ background: 'none', border: 'none', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: 4 }}
                      >
                        NET <ArrowUpDown size={12} />
                      </button>
                    </th>
                    <th>
                      <button
                        type="button"
                        onClick={() => toggleSort('alertCount')}
                        style={{ background: 'none', border: 'none', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: 4 }}
                      >
                        ALERTS <ArrowUpDown size={12} />
                      </button>
                    </th>
                    <th>LAST SEEN</th>
                  </tr>
                </thead>
                <tbody>
                  {paged.map((d) => (
                    <tr
                      key={d.id}
                      className="clickable"
                      onClick={() => navigate(`/devices/${d.id}`)}
                    >
                      <td onClick={(e) => e.stopPropagation()}>
                        <input
                          type="checkbox"
                          checked={selectedIds.has(d.id)}
                          onChange={() => toggleRow(d.id)}
                          aria-label={`Select ${d.id}`}
                        />
                      </td>
                      <td>
                        <div className="mono" style={{ fontWeight: 600, color: 'var(--accent-gold)' }}>
                          {d.id}
                        </div>
                        <div style={{ fontSize: '0.73rem', color: 'var(--text-muted)' }}>
                          Row {d.labPosition.row} • Seat {d.labPosition.seat}
                        </div>
                      </td>
                      <td>
                        <div className="mono">{d.ipAddress}</div>
                        <div className="mono" style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                          {d.macAddress}
                        </div>
                      </td>
                      <td>
                        <div>{d.os}</div>
                        <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>{d.osVersion}</div>
                      </td>
                      <td>
                        <DeviceStatusBadge status={d.status} />
                      </td>
                      <td>
                        <HealthBadge health={d.securityHealth} />
                      </td>
                      <td className="mono">{d.status === 'offline' ? '—' : `${d.cpuUsage}%`}</td>
                      <td className="mono">{d.status === 'offline' ? '—' : `${d.memoryUsage}%`}</td>
                      <td className="mono">
                        {d.status === 'offline' ? '—' : formatMbps(d.networkUsageMbps)}
                      </td>
                      <td className="mono">
                        {d.alertCount > 0 ? (
                          <Badge tone="critical">{d.alertCount}</Badge>
                        ) : (
                          <span style={{ color: 'var(--text-muted)' }}>0</span>
                        )}
                      </td>
                      <td className="mono" style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                        {formatTimestamp(d.lastSeen, dateFormat)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="netra-pagination">
              <div>
                Showing {(currentPage - 1) * pageSize + 1}–
                {Math.min(currentPage * pageSize, filtered.length)} of {filtered.length} endpoints
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <select
                  className="netra-select"
                  value={pageSize}
                  onChange={(e) => {
                    setPageSize(Number(e.target.value));
                    setPage(1);
                  }}
                  aria-label="Rows per page"
                >
                  <option value={10}>10 / page</option>
                  <option value={15}>15 / page</option>
                  <option value={25}>25 / page</option>
                  <option value={50}>50 / page</option>
                </select>
                <Button
                  size="sm"
                  variant="secondary"
                  disabled={currentPage <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  Prev
                </Button>
                <span className="mono">
                  {currentPage} / {totalPages}
                </span>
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
    </div>
  );
}
