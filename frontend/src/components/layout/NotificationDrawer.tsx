import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCheck, Search, Trash2, ArrowUpRight, BellOff } from 'lucide-react';
import { useNetraStore } from '@/stores/useNetraStore';
import { formatTimestamp } from '@/utils/format';
import { Button } from '@/components/ui/Button';
import { Drawer } from '@/components/ui/Drawer';
import { SeverityBadge } from '@/components/ui/Badge';
import { EmptyState } from '@/components/ui/EmptyState';

export function NotificationDrawer() {
  const navigate = useNavigate();
  const open = useNetraStore((s) => s.notificationDrawerOpen);
  const setOpen = useNetraStore((s) => s.setNotificationDrawerOpen);
  const notifications = useNetraStore((s) => s.notifications);
  const markRead = useNetraStore((s) => s.markNotificationRead);
  const markAllRead = useNetraStore((s) => s.markAllNotificationsRead);
  const clearAll = useNetraStore((s) => s.clearNotifications);
  const dateFormat = useNetraStore((s) => s.settings.dateFormat);

  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return notifications;
    return notifications.filter(
      (n) =>
        n.title.toLowerCase().includes(q) ||
        n.message.toLowerCase().includes(q) ||
        n.severity.toLowerCase().includes(q),
    );
  }, [notifications, query]);

  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <Drawer
      open={open}
      onClose={() => setOpen(false)}
      title={`Notification Center (${unreadCount} unread)`}
      subtitle="Persisted locally in Demo Mode"
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <div style={{ position: 'relative', flex: 1 }}>
            <Search
              size={14}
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
              style={{ width: '100%', paddingLeft: 30 }}
              placeholder="Search notifications..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
        </div>

        <div style={{ display: 'flex', gap: 8, justifyContent: 'space-between' }}>
          <Button size="sm" variant="secondary" onClick={markAllRead} disabled={unreadCount === 0}>
            <CheckCheck size={14} /> Mark all read
          </Button>
          <Button
            size="sm"
            variant="ghost"
            onClick={clearAll}
            disabled={notifications.length === 0}
          >
            <Trash2 size={14} /> Clear all
          </Button>
        </div>

        {filtered.length === 0 ? (
          <EmptyState
            icon={<BellOff size={26} />}
            title="No notifications"
            description="No matching SOC notifications in the queue."
          />
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {filtered.map((n) => (
              <div
                key={n.id}
                style={{
                  padding: 12,
                  borderRadius: 'var(--radius-sm)',
                  border: `1px solid ${n.read ? 'var(--border-subtle)' : 'var(--accent-gold-border)'}`,
                  background: n.read ? 'var(--bg-card)' : 'var(--bg-elevated)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 6,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                  <SeverityBadge severity={n.severity} />
                  <span className="mono" style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                    {formatTimestamp(n.timestamp, dateFormat)}
                  </span>
                </div>
                <div style={{ fontWeight: 600, fontSize: '0.86rem' }}>{n.title}</div>
                <p style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>{n.message}</p>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 4 }}>
                  {!n.read ? (
                    <Button size="sm" variant="ghost" onClick={() => markRead(n.id)}>
                      Mark read
                    </Button>
                  ) : (
                    <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Read</span>
                  )}
                  {n.route && (
                    <Button
                      size="sm"
                      variant="cyan"
                      onClick={() => {
                        markRead(n.id);
                        setOpen(false);
                        navigate(n.route!);
                      }}
                    >
                      Inspect <ArrowUpRight size={13} />
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </Drawer>
  );
}
