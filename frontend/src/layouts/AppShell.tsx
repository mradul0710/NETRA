import { useEffect, useState, type ReactNode } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  Bell,
  ChevronLeft,
  ChevronRight,
  LogOut,
  Menu,
  Search,
  ShieldCheck,
  UserCircle2,
  X,
} from 'lucide-react';
import { NAV_ITEMS } from '@/app/navigation';
import { useNetraStore } from '@/stores/useNetraStore';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { NotificationDrawer } from '@/components/layout/NotificationDrawer';
import { GlobalSearchModal } from '@/components/layout/GlobalSearchModal';
import { ToastContainer } from '@/components/ui/ToastContainer';
import './appShell.css';

const SECTIONS: Array<'Operations' | 'Telemetry' | 'Security' | 'Platform'> = [
  'Operations',
  'Telemetry',
  'Security',
  'Platform',
];

export function AppShell({ children }: { children: ReactNode }) {
  const location = useLocation();
  const navigate = useNavigate();

  const settings = useNetraStore((s) => s.settings);
  const updateSettings = useNetraStore((s) => s.updateSettings);
  const backendConnection = useNetraStore((s) => s.backendConnection);
  const monitoringState = useNetraStore((s) => s.monitoringState);
  const notifications = useNetraStore((s) => s.notifications);
  const alerts = useNetraStore((s) => s.alerts);
  const user = useNetraStore((s) => s.user);
  const logoutUser = useNetraStore((s) => s.logoutUser);
  const mobileNavOpen = useNetraStore((s) => s.mobileNavOpen);
  const setMobileNavOpen = useNetraStore((s) => s.setMobileNavOpen);
  const setNotificationDrawerOpen = useNetraStore((s) => s.setNotificationDrawerOpen);
  const setSearchOverlayOpen = useNetraStore((s) => s.setSearchOverlayOpen);

  const [nowText, setNowText] = useState(() => new Date().toLocaleTimeString());

  useEffect(() => {
    const id = window.setInterval(() => setNowText(new Date().toLocaleTimeString()), 1000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', settings.theme);
    document.documentElement.setAttribute('data-density', settings.density);
  }, [settings.theme, settings.density]);

  const unreadCount = notifications.filter((n) => !n.read).length;
  const openAlertCount = alerts.filter((a) => a.status === 'New' || a.status === 'Investigating').length;

  const activeNav =
    NAV_ITEMS.find((item) =>
      item.path === '/' ? location.pathname === '/' : location.pathname.startsWith(item.path),
    ) ?? NAV_ITEMS[0];

  const collapsed = settings.sidebarCollapsed;

  const backendBadge =
    backendConnection === 'API_CONNECTED'
      ? { tone: 'success' as const, label: 'API CONNECTED' }
      : backendConnection === 'API_NOT_CONNECTED'
        ? { tone: 'critical' as const, label: 'API NOT CONNECTED' }
        : { tone: 'gold' as const, label: 'DEMO MODE' };

  const monitorBadge =
    monitoringState === 'MONITORING_ACTIVE'
      ? { tone: 'info' as const, label: 'MONITORING ACTIVE' }
      : monitoringState === 'MONITORING_PAUSED'
        ? { tone: 'warning' as const, label: 'MONITORING PAUSED' }
        : { tone: 'critical' as const, label: 'DATA SOURCE OFFLINE' };

  const renderNavLinks = (isMobile = false) => (
    <nav className="sidebar-nav" aria-label="Primary SOC Navigation">
      {SECTIONS.map((section) => (
        <div key={section}>
          {(!collapsed || isMobile) && <div className="nav-section-label">{section}</div>}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
            {NAV_ITEMS.filter((item) => item.section === section).map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.id}
                  to={item.path}
                  end={item.path === '/'}
                  title={collapsed && !isMobile ? item.label : undefined}
                  onClick={() => isMobile && setMobileNavOpen(false)}
                  className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
                >
                  <Icon size={17} style={{ flexShrink: 0 }} />
                  {(!collapsed || isMobile) && (
                    <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {item.label}
                    </span>
                  )}
                  {(!collapsed || isMobile) && item.id === 'alerts' && openAlertCount > 0 && (
                    <span
                      className="mono"
                      style={{
                        fontSize: '0.7rem',
                        padding: '1px 6px',
                        borderRadius: 999,
                        background: 'var(--status-critical-soft)',
                        color: 'var(--status-critical)',
                      }}
                    >
                      {openAlertCount}
                    </span>
                  )}
                </NavLink>
              );
            })}
          </div>
        </div>
      ))}
    </nav>
  );

  return (
    <div className="app-shell">
      {/* Desktop Sidebar */}
      <aside className={`app-sidebar desktop-only ${collapsed ? 'collapsed' : ''}`}>
        <div className="sidebar-brand">
          <div className="brand-mark-wrap">
            <img src="/netra-mark.svg" alt="NETRA emblem" width={32} height={32} />
            {!collapsed && (
              <div>
                <div className="brand-title">NETRA</div>
                <div className="brand-sub">SOC &amp; Lab Telemetry</div>
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={() => updateSettings({ sidebarCollapsed: !collapsed })}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="netra-btn netra-btn-ghost netra-btn-sm"
            style={{ padding: 6 }}
          >
            {collapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
          </button>
        </div>

        {renderNavLinks(false)}

        {!collapsed && (
          <div
            style={{
              padding: '12px 14px',
              borderTop: '1px solid var(--border-subtle)',
              fontSize: '0.72rem',
              color: 'var(--text-muted)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: 'var(--text-secondary)' }}>
              <ShieldCheck size={13} color="var(--accent-gold)" />
              <span>Authorized Lab Scope</span>
            </div>
            <div style={{ marginTop: 4 }}>{settings.labName}</div>
          </div>
        )}
      </aside>

      {/* Mobile Drawer */}
      {mobileNavOpen && (
        <div
          className="mobile-drawer-overlay"
          onClick={(e) => {
            if (e.target === e.currentTarget) setMobileNavOpen(false);
          }}
        >
          <aside className="app-sidebar" style={{ width: 270 }}>
            <div className="sidebar-brand">
              <div className="brand-mark-wrap">
                <img src="/netra-mark.svg" alt="NETRA emblem" width={30} height={30} />
                <div>
                  <div className="brand-title">NETRA</div>
                  <div className="brand-sub">SOC Platform</div>
                </div>
              </div>
              <Button variant="ghost" size="sm" onClick={() => setMobileNavOpen(false)} aria-label="Close menu">
                <X size={16} />
              </Button>
            </div>
            {renderNavLinks(true)}
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="app-main-wrap">
        <header className="app-topbar no-print">
          <div className="topbar-left">
            <Button
              variant="ghost"
              size="sm"
              className="mobile-menu-btn"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Open navigation menu"
            >
              <Menu size={18} />
            </Button>

            <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
              <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>NETRA</span>
              <span style={{ color: 'var(--text-muted)' }}>/</span>
              <span
                style={{
                  fontWeight: 600,
                  fontSize: '0.9rem',
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                }}
              >
                {activeNav?.label}
              </span>
            </div>
          </div>

          <div className="topbar-right">
            <button
              type="button"
              className="search-trigger"
              onClick={() => setSearchOverlayOpen(true)}
              aria-label="Open global search"
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}>
                <Search size={14} />
                <span className="search-trigger-label">Search devices, alerts...</span>
              </span>
              <kbd
                className="mono"
                style={{
                  fontSize: '0.68rem',
                  padding: '2px 5px',
                  borderRadius: 4,
                  background: 'var(--bg-elevated)',
                  border: '1px solid var(--border-subtle)',
                }}
              >
                Ctrl K
              </kbd>
            </button>

            <div className="status-hide-sm" style={{ display: 'flex', gap: 6 }}>
              <Badge tone={backendBadge.tone} dot>
                {backendBadge.label}
              </Badge>
              <Badge tone={monitorBadge.tone} dot>
                {monitorBadge.label}
              </Badge>
            </div>

            <span className="mono topbar-clock" style={{ fontSize: '0.76rem', color: 'var(--text-secondary)' }}>
              {nowText}
            </span>

            <Button
              variant="secondary"
              size="sm"
              onClick={() => setNotificationDrawerOpen(true)}
              aria-label="Open notifications"
              style={{ position: 'relative' }}
            >
              <Bell size={15} />
              {unreadCount > 0 && (
                <span
                  className="mono"
                  style={{
                    fontSize: '0.68rem',
                    fontWeight: 700,
                    color: 'var(--status-critical)',
                  }}
                >
                  {unreadCount}
                </span>
              )}
            </Button>

            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => navigate('/settings')}
                title={user ? `${user.displayName} (${user.role})` : 'Sign in'}
              >
                <UserCircle2 size={17} color="var(--accent-gold)" />
                <span className="status-hide-sm" style={{ fontSize: '0.8rem' }}>
                  {user?.displayName ?? 'Guest'}
                </span>
              </Button>
              {user && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    logoutUser();
                    navigate('/login');
                  }}
                  aria-label="Sign out"
                  title="Sign out"
                >
                  <LogOut size={15} />
                </Button>
              )}
            </div>
          </div>
        </header>

        <main className="app-content">{children}</main>
      </div>

      <NotificationDrawer />
      <GlobalSearchModal />
      <ToastContainer />
    </div>
  );
}
