import { CheckCircle2, Plug, ShieldCheck, Terminal } from 'lucide-react';
import { useNetraStore } from '@/stores/useNetraStore';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';

export default function IntegrationsPage() {
  const integrations = useNetraStore((s) => s.integrations);
  const checkBackendHealth = useNetraStore((s) => s.checkBackendHealth);
  const backendConnection = useNetraStore((s) => s.backendConnection);

  return (
    <div className="page-stack">
      <div className="page-header">
        <div>
          <h1 className="page-title">Security Integrations</h1>
          <p className="page-subtitle">
            Authorized telemetry connectors (Wazuh, Suricata, Nmap, Endpoint Agents) — configuration &amp; readiness matrix
          </p>
        </div>

        <Button variant="secondary" onClick={() => checkBackendHealth()}>
          <Plug size={14} /> Verify Backend Collector API
        </Button>
      </div>

      <div
        style={{
          padding: '12px 16px',
          borderRadius: 'var(--radius-md)',
          background: 'var(--accent-gold-soft)',
          border: '1px solid var(--accent-gold-border)',
          fontSize: '0.82rem',
          display: 'flex',
          alignItems: 'center',
          gap: 10,
        }}
      >
        <ShieldCheck size={17} color="var(--accent-gold)" style={{ flexShrink: 0 }} />
        <span>
          <strong>Integrity Guarantee:</strong> External security collectors are explicitly reported as{' '}
          <span className="mono">NOT CONFIGURED</span> or <span className="mono">STANDBY</span> until real
          institutional credentials and authorized network sensors are connected to the FastAPI backend. Backend status:{' '}
          <span className="mono">{backendConnection}</span>.
        </span>
      </div>

      <div className="grid-2">
        {integrations.map((mod) => (
          <Card
            key={mod.id}
            title={mod.name}
            subtitle={mod.role}
            action={
              <Badge tone={mod.status === 'standby' ? 'info' : 'neutral'} dot>
                {mod.status.toUpperCase()}
              </Badge>
            }
          >
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div
                style={{
                  padding: 10,
                  borderRadius: 'var(--radius-sm)',
                  background: 'var(--bg-elevated)',
                  fontSize: '0.78rem',
                }}
              >
                <div>
                  <span style={{ color: 'var(--text-muted)' }}>Target Endpoint: </span>
                  <span className="mono">{mod.endpoint}</span>
                </div>
                <div style={{ marginTop: 4 }}>
                  <span style={{ color: 'var(--text-muted)' }}>Authentication: </span>
                  <span>{mod.authMethod}</span>
                </div>
              </div>

              <div>
                <div style={{ fontSize: '0.73rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: 6 }}>
                  CAPABILITIES
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                  {mod.capabilities.map((cap) => (
                    <div
                      key={cap}
                      style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.8rem' }}
                    >
                      <CheckCircle2 size={14} color="var(--accent-cyan)" style={{ flexShrink: 0 }} />
                      <span>{cap}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div
                style={{
                  padding: 10,
                  borderRadius: 'var(--radius-sm)',
                  border: '1px solid var(--border-subtle)',
                  fontSize: '0.76rem',
                  color: 'var(--text-secondary)',
                  display: 'flex',
                  gap: 8,
                }}
              >
                <Terminal size={14} color="var(--accent-gold)" style={{ flexShrink: 0, marginTop: 2 }} />
                <span>{mod.notes}</span>
              </div>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
