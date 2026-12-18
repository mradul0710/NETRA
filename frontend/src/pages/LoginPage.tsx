import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Lock, ShieldCheck } from 'lucide-react';
import { useNetraStore } from '@/stores/useNetraStore';
import type { UserRole } from '@/types/netra';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';

const ROLES: Array<{ role: UserRole; scope: string }> = [
  { role: 'Super Administrator', scope: 'Full system configuration, integration secrets, RBAC & destructive resets' },
  { role: 'Administrator', scope: 'Laboratory configuration, device inventory, alerts & report generation' },
  { role: 'SOC Analyst', scope: 'Incident triage, investigation notes, event logs & threat correlation' },
  { role: 'Read-only Viewer', scope: 'Read-only visibility into dashboards, topology, and reports' },
];

export default function LoginPage() {
  const navigate = useNavigate();
  const loginDemoUser = useNetraStore((s) => s.loginDemoUser);
  const [displayName, setDisplayName] = useState('Mradul Sharma');
  const [selectedRole, setSelectedRole] = useState<UserRole>('Super Administrator');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    loginDemoUser(displayName, selectedRole);
    navigate('/');
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'grid',
        placeItems: 'center',
        padding: 20,
        background:
          'radial-gradient(circle at 20% 20%, rgba(214, 183, 122, 0.08), transparent 45%), radial-gradient(circle at 80% 80%, rgba(54, 197, 240, 0.08), transparent 45%), var(--bg-canvas)',
      }}
    >
      <form
        onSubmit={handleSubmit}
        className="netra-card"
        style={{ width: '100%', maxWidth: 460, display: 'flex', flexDirection: 'column', gap: 16 }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <img src="/netra-mark.svg" alt="NETRA" width={40} height={40} />
          <div>
            <h1 style={{ fontSize: '1.25rem', color: 'var(--accent-gold)', letterSpacing: '0.06em' }}>
              NETRA
            </h1>
            <p style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
              Network Threat &amp; Endpoint Response Architecture
            </p>
          </div>
        </div>

        <div
          style={{
            padding: 10,
            borderRadius: 'var(--radius-sm)',
            background: 'var(--accent-gold-soft)',
            border: '1px solid var(--accent-gold-border)',
            fontSize: '0.77rem',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 600, marginBottom: 4 }}>
            <Lock size={14} color="var(--accent-gold)" /> LOCAL DEMO ACCESS MODE
          </div>
          This interface demonstrates NETRA&apos;s RBAC role architecture locally. Production deployments must
          enforce FastAPI JWT/OIDC authentication via backend environment configuration.
        </div>

        <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: '0.82rem' }}>
          Operator Display Name
          <input
            className="netra-input"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            required
          />
        </label>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <span style={{ fontSize: '0.82rem', fontWeight: 500 }}>Select Demo RBAC Role</span>
          {ROLES.map((item) => {
            const active = selectedRole === item.role;
            return (
              <button
                key={item.role}
                type="button"
                onClick={() => setSelectedRole(item.role)}
                style={{
                  textAlign: 'left',
                  padding: '10px 12px',
                  borderRadius: 'var(--radius-sm)',
                  border: active ? '1.5px solid var(--accent-gold)' : '1px solid var(--border-subtle)',
                  background: active ? 'var(--accent-gold-soft)' : 'var(--bg-elevated)',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontWeight: 600, fontSize: '0.85rem' }}>{item.role}</span>
                  {active && <Badge tone="gold">Selected</Badge>}
                </div>
                <div style={{ fontSize: '0.74rem', color: 'var(--text-secondary)', marginTop: 3 }}>
                  {item.scope}
                </div>
              </button>
            );
          })}
        </div>

        <Button type="submit" variant="primary" style={{ width: '100%', height: 42 }}>
          <ShieldCheck size={16} /> Enter NETRA SOC Console (Demo Mode)
        </Button>
      </form>
    </div>
  );
}
