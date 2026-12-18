import { useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Download, Search, ShieldCheck, UserCheck } from 'lucide-react';
import { useNetraStore } from '@/stores/useNetraStore';
import type { AlertStatus, SecurityAlert } from '@/types/netra';
import { exportToCsv } from '@/utils/export';
import { SEVERITY_ORDER, formatTimestamp } from '@/utils/format';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { AlertStatusBadge, SeverityBadge } from '@/components/ui/Badge';
import { Drawer } from '@/components/ui/Drawer';
import { EmptyState } from '@/components/ui/EmptyState';

const NoteSchema = z.object({
  content: z.string().trim().min(4, 'Investigation note must be at least 4 characters.').max(600),
});

type NoteFormValues = z.infer<typeof NoteSchema>;

export default function SecurityAlertsPage() {
  const alerts = useNetraStore((s) => s.alerts);
  const updateAlertStatus = useNetraStore((s) => s.updateAlertStatus);
  const assignAlertAnalyst = useNetraStore((s) => s.assignAlertAnalyst);
  const addAlertNote = useNetraStore((s) => s.addAlertNote);
  const dateFormat = useNetraStore((s) => s.settings.dateFormat);
  const addToast = useNetraStore((s) => s.addToast);

  const [query, setQuery] = useState('');
  const [severityFilter, setSeverityFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [sortBy, setSortBy] = useState<'newest' | 'severity'>('newest');
  const [activeAlertId, setActiveAlertId] = useState<string | null>(null);
  const [analystDraft, setAnalystDraft] = useState('Mradul Sharma (SOC)');

  const activeAlert: SecurityAlert | undefined = useMemo(
    () => alerts.find((a) => a.id === activeAlertId),
    [alerts, activeAlertId],
  );

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<NoteFormValues>({
    resolver: zodResolver(NoteSchema),
    defaultValues: { content: '' },
  });

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return alerts
      .filter((a) => {
        if (severityFilter !== 'all' && a.severity !== severityFilter) return false;
        if (statusFilter !== 'all' && a.status !== statusFilter) return false;
        if (!q) return true;
        return (
          a.id.toLowerCase().includes(q) ||
          a.deviceId.toLowerCase().includes(q) ||
          a.detectionType.toLowerCase().includes(q) ||
          a.description.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        if (sortBy === 'severity') {
          return SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity];
        }
        return b.timestamp.localeCompare(a.timestamp);
      });
  }, [alerts, query, severityFilter, statusFilter, sortBy]);

  const onAddNote = async (values: NoteFormValues) => {
    if (!activeAlert) return;
    await addAlertNote(activeAlert.id, values.content);
    reset();
  };

  return (
    <div className="page-stack">
      <div className="page-header">
        <div>
          <h1 className="page-title">Security Alert Management</h1>
          <p className="page-subtitle">
            SOC incident queue, triage status workflow, analyst assignment, and investigation notes
          </p>
        </div>

        <Button
          variant="primary"
          onClick={() => {
            exportToCsv(
              filtered.map((a) => ({
                alert_id: a.id,
                device_id: a.deviceId,
                source: a.source,
                detection_type: a.detectionType,
                severity: a.severity,
                status: a.status,
                analyst: a.assignedAnalyst,
                timestamp: a.timestamp,
                description: a.description,
              })),
              'netra-security-alerts.csv',
            );
            addToast({ title: `Exported ${filtered.length} alerts to CSV`, tone: 'success' });
          }}
        >
          <Download size={14} /> Export Alerts CSV
        </Button>
      </div>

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
            placeholder="Search Alert ID, device, or indicator..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>

        <select className="netra-select" value={severityFilter} onChange={(e) => setSeverityFilter(e.target.value)}>
          <option value="all">All Severities</option>
          <option value="critical">Critical</option>
          <option value="high">High</option>
          <option value="medium">Medium</option>
          <option value="low">Low</option>
          <option value="info">Informational</option>
        </select>

        <select className="netra-select" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="all">All Statuses</option>
          <option value="New">New</option>
          <option value="Investigating">Investigating</option>
          <option value="Resolved">Resolved</option>
          <option value="False Positive">False Positive</option>
        </select>

        <select
          className="netra-select"
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
        >
          <option value="newest">Sort: Newest First</option>
          <option value="severity">Sort: Highest Severity</option>
        </select>
      </div>

      <Card title={`Incident Queue (${filtered.length})`}>
        {filtered.length === 0 ? (
          <EmptyState
            icon={<ShieldCheck size={28} />}
            title="No matching security alerts"
            description="No incidents match your current filter selection."
          />
        ) : (
          <div className="table-scroll">
            <table className="netra-table">
              <thead>
                <tr>
                  <th>Alert ID</th>
                  <th>Device</th>
                  <th>Source</th>
                  <th>Detection Type</th>
                  <th>Severity</th>
                  <th>Status</th>
                  <th>Analyst</th>
                  <th>Timestamp</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((alert) => (
                  <tr
                    key={alert.id}
                    className="clickable"
                    onClick={() => {
                      setActiveAlertId(alert.id);
                      setAnalystDraft(alert.assignedAnalyst);
                    }}
                  >
                    <td className="mono" style={{ color: 'var(--accent-gold)', fontWeight: 600 }}>
                      {alert.id}
                    </td>
                    <td className="mono">{alert.deviceId}</td>
                    <td>{alert.source}</td>
                    <td style={{ fontWeight: 500 }}>{alert.detectionType}</td>
                    <td>
                      <SeverityBadge severity={alert.severity} />
                    </td>
                    <td>
                      <AlertStatusBadge status={alert.status} />
                    </td>
                    <td style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                      {alert.assignedAnalyst}
                    </td>
                    <td className="mono" style={{ fontSize: '0.74rem', whiteSpace: 'nowrap' }}>
                      {formatTimestamp(alert.timestamp, dateFormat)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Investigation Drawer */}
      <Drawer
        open={Boolean(activeAlert)}
        onClose={() => setActiveAlertId(null)}
        title={activeAlert ? `${activeAlert.id} — Investigation` : 'Alert Investigation'}
        subtitle={activeAlert ? `${activeAlert.deviceId} • ${activeAlert.source}` : undefined}
      >
        {activeAlert && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <SeverityBadge severity={activeAlert.severity} />
              <AlertStatusBadge status={activeAlert.status} />
            </div>

            <div>
              <div style={{ fontWeight: 600, fontSize: '0.96rem' }}>{activeAlert.detectionType}</div>
              <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', marginTop: 6 }}>
                {activeAlert.description}
              </p>
              {activeAlert.sourceIndicator && (
                <div className="mono" style={{ fontSize: '0.78rem', color: 'var(--accent-cyan)', marginTop: 6 }}>
                  Indicator: {activeAlert.sourceIndicator}
                </div>
              )}
            </div>

            {/* Status actions */}
            <div>
              <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', marginBottom: 6, fontWeight: 600 }}>
                CHANGE WORKFLOW STATUS
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {(['New', 'Investigating', 'Resolved', 'False Positive'] as AlertStatus[]).map((st) => (
                  <Button
                    key={st}
                    size="sm"
                    variant={activeAlert.status === st ? 'primary' : 'secondary'}
                    onClick={() => updateAlertStatus(activeAlert.id, st)}
                  >
                    {st}
                  </Button>
                ))}
              </div>
            </div>

            {/* Analyst Assignment */}
            <div>
              <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', marginBottom: 6, fontWeight: 600 }}>
                ASSIGN ANALYST
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <select
                  className="netra-select"
                  style={{ flex: 1 }}
                  value={analystDraft}
                  onChange={(e) => setAnalystDraft(e.target.value)}
                >
                  <option value="Mradul Sharma (SOC)">Mradul Sharma (SOC)</option>
                  <option value="Lab NetOps">Lab NetOps</option>
                  <option value="Tier-2 Incident Lead">Tier-2 Incident Lead</option>
                  <option value="Unassigned">Unassigned</option>
                </select>
                <Button
                  size="sm"
                  variant="cyan"
                  onClick={() => assignAlertAnalyst(activeAlert.id, analystDraft)}
                >
                  <UserCheck size={14} /> Assign
                </Button>
              </div>
            </div>

            {/* Add Note Form */}
            <form onSubmit={handleSubmit(onAddNote)} style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <label htmlFor="alert-note-input" style={{ fontSize: '0.74rem', color: 'var(--text-muted)', fontWeight: 600 }}>
                ADD INVESTIGATION NOTE
              </label>
              <textarea
                id="alert-note-input"
                className="netra-textarea"
                placeholder="Document findings, packet telemetry correlation, or containment decision..."
                {...register('content')}
              />
              {errors.content && (
                <span style={{ fontSize: '0.74rem', color: 'var(--status-critical)' }}>
                  {errors.content.message}
                </span>
              )}
              <Button type="submit" variant="primary" size="sm" style={{ alignSelf: 'flex-start' }}>
                Save Investigation Note
              </Button>
            </form>

            {/* Notes List */}
            <div>
              <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', marginBottom: 6, fontWeight: 600 }}>
                NOTES ({activeAlert.notes.length})
              </div>
              {activeAlert.notes.length === 0 ? (
                <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>No notes recorded yet.</p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {activeAlert.notes.map((n) => (
                    <div
                      key={n.id}
                      style={{
                        padding: 10,
                        borderRadius: 'var(--radius-sm)',
                        background: 'var(--bg-elevated)',
                        border: '1px solid var(--border-subtle)',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                        <span style={{ color: 'var(--accent-gold)', fontWeight: 600 }}>{n.author}</span>
                        <span className="mono">{formatTimestamp(n.timestamp, dateFormat)}</span>
                      </div>
                      <p style={{ fontSize: '0.8rem', marginTop: 4 }}>{n.content}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Investigation Timeline */}
            <div>
              <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', marginBottom: 6, fontWeight: 600 }}>
                INVESTIGATION TIMELINE
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {activeAlert.timeline.map((step) => (
                  <div
                    key={step.id}
                    style={{
                      paddingLeft: 10,
                      borderLeft: '2px solid var(--accent-cyan-border)',
                      fontSize: '0.78rem',
                    }}
                  >
                    <div style={{ fontWeight: 500 }}>{step.action}</div>
                    <div className="mono" style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                      {step.actor} • {formatTimestamp(step.timestamp, dateFormat)}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </Drawer>
    </div>
  );
}
