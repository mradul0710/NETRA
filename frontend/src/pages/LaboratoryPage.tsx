import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Building2, ExternalLink, MapPin, Monitor, Search } from 'lucide-react';
import { useNetraStore } from '@/stores/useNetraStore';
import type { EndpointDevice } from '@/types/netra';
import { formatMbps } from '@/utils/format';
import { Card } from '@/components/ui/Card';
import { LabPhotoFrame } from '@/components/ui/LabPhotoFrame';
import { Badge, DeviceStatusBadge, HealthBadge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';

const ROWS: Array<'A' | 'B' | 'C' | 'D' | 'E'> = ['A', 'B', 'C', 'D', 'E'];

export default function LaboratoryPage() {
  const navigate = useNavigate();
  const devices = useNetraStore((s) => s.devices);
  const assignLocation = useNetraStore((s) => s.assignDeviceLocation);
  const labName = useNetraStore((s) => s.settings.labName);

  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'online' | 'degraded' | 'offline'>('all');
  const [selectedId, setSelectedId] = useState<string>(devices[0]?.id ?? 'LAB-PC-01');
  const [assignRow, setAssignRow] = useState<'A' | 'B' | 'C' | 'D' | 'E'>('A');
  const [assignSeat, setAssignSeat] = useState<number>(1);

  const selectedDevice = useMemo(
    () => devices.find((d) => d.id === selectedId) ?? devices[0],
    [devices, selectedId],
  );

  const filteredIds = useMemo(() => {
    const q = query.trim().toLowerCase();
    return new Set(
      devices
        .filter((d) => {
          if (statusFilter !== 'all' && d.status !== statusFilter) return false;
          if (!q) return true;
          return (
            d.id.toLowerCase().includes(q) ||
            d.ipAddress.toLowerCase().includes(q) ||
            `row ${d.labPosition.row.toLowerCase()}`.includes(q)
          );
        })
        .map((d) => d.id),
    );
  }, [devices, query, statusFilter]);

  const counts = useMemo(() => {
    const online = devices.filter((d) => d.status === 'online').length;
    const degraded = devices.filter((d) => d.status === 'degraded').length;
    const offline = devices.filter((d) => d.status === 'offline').length;
    return { online, degraded, offline };
  }, [devices]);

  const colorForDevice = (dev: EndpointDevice) => {
    if (dev.status === 'offline') return 'var(--text-muted)';
    if (dev.securityHealth === 'critical') return 'var(--status-critical)';
    if (dev.securityHealth === 'warning' || dev.status === 'degraded') return 'var(--status-warning)';
    return 'var(--status-success)';
  };

  return (
    <div className="page-stack">
      <div className="page-header">
        <div>
          <div style={{ display: 'flex', gap: 8, marginBottom: 4 }}>
            <Badge tone="gold">DIGITAL / DEMO WORKSTATION MAPPING</Badge>
          </div>
          <h1 className="page-title">Laboratory Overview</h1>
          <p className="page-subtitle">
            {labName} — Physical reference photograph, infrastructure zones, and interactive workstation rows
          </p>
        </div>

        <div className="page-actions">
          <Badge tone="success" dot>{counts.online} Online</Badge>
          <Badge tone="warning" dot>{counts.degraded} Degraded</Badge>
          <Badge tone="neutral" dot>{counts.offline} Offline</Badge>
        </div>
      </div>

      {/* Physical Photo + Infrastructure Summary */}
      <div className="grid-asymmetric">
        <Card
          title="Physical Laboratory Environment"
          subtitle="Workstation rows, computer monitors, glass partitions & central aisle"
        >
          <LabPhotoFrame />
        </Card>

        <Card
          title="Laboratory Infrastructure Summary"
          subtitle="Logical switch & VLAN zone mapping"
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div
              style={{
                padding: 12,
                borderRadius: 'var(--radius-sm)',
                background: 'var(--bg-elevated)',
                border: '1px solid var(--border-subtle)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 600 }}>
                <Building2 size={16} color="var(--accent-gold)" /> North Wing (Rows A–C)
              </div>
              <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: 4 }}>
                30 workstations connected to <span className="mono">SW-LAB-A</span> on{' '}
                <span className="mono">VLAN-10-LAB-NORTH</span>.
              </p>
            </div>

            <div
              style={{
                padding: 12,
                borderRadius: 'var(--radius-sm)',
                background: 'var(--bg-elevated)',
                border: '1px solid var(--border-subtle)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 600 }}>
                <Building2 size={16} color="var(--accent-cyan)" /> South Wing (Rows D–E)
              </div>
              <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: 4 }}>
                20 workstations connected to <span className="mono">SW-LAB-B</span> on{' '}
                <span className="mono">VLAN-20-LAB-SOUTH</span>.
              </p>
            </div>

            <div
              style={{
                padding: 12,
                borderRadius: 'var(--radius-sm)',
                background: 'var(--accent-gold-soft)',
                border: '1px solid var(--accent-gold-border)',
                fontSize: '0.78rem',
                color: 'var(--text-primary)',
              }}
            >
              <strong>Mapping Notice:</strong> This 2D grid is a digital/demo representation assigning{' '}
              <span className="mono">LAB-PC-01..50</span> across Rows A–E. Exact physical desk positions require
              manual switch-port / MAC calibration.
            </div>
          </div>
        </Card>
      </div>

      {/* Filter & 2D Interactive Workstation Layout */}
      <div className="filter-bar">
        <div style={{ position: 'relative', flex: '1 1 240px' }}>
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
            placeholder="Search workstation ID, IP, or row..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <select
          className="netra-select"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
          aria-label="Filter workstation status"
        >
          <option value="all">All Statuses</option>
          <option value="online">Online Only</option>
          <option value="degraded">Degraded Only</option>
          <option value="offline">Offline Only</option>
        </select>
      </div>

      <div className="grid-asymmetric">
        <Card
          title="2D Interactive Workstation Grid (50 Demo Seats)"
          subtitle="Click any workstation tile to inspect telemetry or reassign seat"
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {ROWS.map((row) => {
              const rowDevices = devices
                .filter((d) => d.labPosition.row === row)
                .sort((a, b) => a.labPosition.seat - b.labPosition.seat);

              return (
                <div key={row}>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      marginBottom: 8,
                      fontSize: '0.78rem',
                      color: 'var(--text-secondary)',
                    }}
                  >
                    <span className="mono" style={{ fontWeight: 700, color: 'var(--accent-gold)' }}>
                      ROW {row}
                    </span>
                    <span>
                      {row <= 'C' ? 'North Wing' : 'South Wing'} • {rowDevices.length} seats
                    </span>
                  </div>
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fill, minmax(92px, 1fr))',
                      gap: 8,
                    }}
                  >
                    {rowDevices.map((dev) => {
                      const matches = filteredIds.has(dev.id);
                      const selected = dev.id === selectedDevice?.id;
                      const dotColor = colorForDevice(dev);

                      return (
                        <button
                          key={dev.id}
                          type="button"
                          onClick={() => {
                            setSelectedId(dev.id);
                            setAssignRow(dev.labPosition.row);
                            setAssignSeat(dev.labPosition.seat);
                          }}
                          style={{
                            padding: '10px 8px',
                            borderRadius: 'var(--radius-sm)',
                            border: selected
                              ? '1.5px solid var(--accent-gold)'
                              : '1px solid var(--border-subtle)',
                            background: selected ? 'var(--accent-gold-soft)' : 'var(--bg-elevated)',
                            opacity: matches ? 1 : 0.28,
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: 'center',
                            gap: 5,
                            transition: 'all 150ms ease',
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                            <Monitor size={14} color={dotColor} />
                            <span
                              style={{
                                width: 6,
                                height: 6,
                                borderRadius: '50%',
                                background: dotColor,
                              }}
                            />
                          </div>
                          <span className="mono" style={{ fontSize: '0.73rem', fontWeight: 600 }}>
                            {dev.id.replace('LAB-', '')}
                          </span>
                          <span className="mono" style={{ fontSize: '0.66rem', color: 'var(--text-muted)' }}>
                            Seat {dev.labPosition.seat}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </Card>

        {/* Selected Workstation Inspector */}
        <Card
          title={selectedDevice ? selectedDevice.id : 'Workstation Inspector'}
          subtitle={selectedDevice ? `${selectedDevice.hostname} (${selectedDevice.ipAddress})` : undefined}
          action={
            selectedDevice && (
              <Button size="sm" variant="cyan" onClick={() => navigate(`/devices/${selectedDevice.id}`)}>
                Full Profile <ExternalLink size={13} />
              </Button>
            )
          }
        >
          {selectedDevice && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <DeviceStatusBadge status={selectedDevice.status} />
                <HealthBadge health={selectedDevice.securityHealth} />
                <Badge tone="info">
                  Row {selectedDevice.labPosition.row} • Seat {selectedDevice.labPosition.seat}
                </Badge>
              </div>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(2, 1fr)',
                  gap: 10,
                  padding: 12,
                  borderRadius: 'var(--radius-sm)',
                  background: 'var(--bg-elevated)',
                  fontSize: '0.8rem',
                }}
              >
                <div>
                  <div style={{ color: 'var(--text-muted)', fontSize: '0.72rem' }}>OS</div>
                  <div>{selectedDevice.os}</div>
                </div>
                <div>
                  <div style={{ color: 'var(--text-muted)', fontSize: '0.72rem' }}>MAC Address</div>
                  <div className="mono">{selectedDevice.macAddress}</div>
                </div>
                <div>
                  <div style={{ color: 'var(--text-muted)', fontSize: '0.72rem' }}>CPU / Memory</div>
                  <div className="mono">
                    {selectedDevice.cpuUsage}% / {selectedDevice.memoryUsage}%
                  </div>
                </div>
                <div>
                  <div style={{ color: 'var(--text-muted)', fontSize: '0.72rem' }}>Throughput</div>
                  <div className="mono">{formatMbps(selectedDevice.networkUsageMbps)}</div>
                </div>
                <div>
                  <div style={{ color: 'var(--text-muted)', fontSize: '0.72rem' }}>Switch / VLAN</div>
                  <div className="mono">{selectedDevice.switchId}</div>
                </div>
                <div>
                  <div style={{ color: 'var(--text-muted)', fontSize: '0.72rem' }}>Active Alerts</div>
                  <div className="mono">{selectedDevice.alertCount}</div>
                </div>
              </div>

              <div
                style={{
                  padding: 12,
                  borderRadius: 'var(--radius-sm)',
                  border: '1px solid var(--border-subtle)',
                  background: 'var(--bg-surface)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 600, fontSize: '0.82rem', marginBottom: 10 }}>
                  <MapPin size={14} color="var(--accent-gold)" /> Update Demo Location Assignment
                </div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <select
                    className="netra-select"
                    value={assignRow}
                    onChange={(e) => setAssignRow(e.target.value as 'A' | 'B' | 'C' | 'D' | 'E')}
                  >
                    {ROWS.map((r) => (
                      <option key={r} value={r}>
                        Row {r}
                      </option>
                    ))}
                  </select>
                  <select
                    className="netra-select"
                    value={assignSeat}
                    onChange={(e) => setAssignSeat(Number(e.target.value))}
                  >
                    {Array.from({ length: 10 }, (_, i) => i + 1).map((s) => (
                      <option key={s} value={s}>
                        Seat {s}
                      </option>
                    ))}
                  </select>
                  <Button
                    size="sm"
                    variant="primary"
                    onClick={() => assignLocation(selectedDevice.id, assignRow, assignSeat)}
                  >
                    Save Seat
                  </Button>
                </div>
              </div>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
