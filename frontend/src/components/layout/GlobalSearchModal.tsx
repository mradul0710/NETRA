import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Cpu, ShieldAlert, FileText, AppWindow, Globe, Clock, X } from 'lucide-react';
import { useNetraStore } from '@/stores/useNetraStore';
import { Modal } from '@/components/ui/Modal';
import { SeverityBadge } from '@/components/ui/Badge';

interface SearchResult {
  id: string;
  category: 'Devices' | 'Alerts' | 'Events' | 'Applications' | 'Domains';
  title: string;
  subtitle: string;
  route: string;
  badge?: 'critical' | 'high' | 'medium' | 'low' | 'info';
}

export function GlobalSearchModal() {
  const navigate = useNavigate();
  const inputRef = useRef<HTMLInputElement | null>(null);
  const open = useNetraStore((s) => s.searchOverlayOpen);
  const setOpen = useNetraStore((s) => s.setSearchOverlayOpen);

  const devices = useNetraStore((s) => s.devices);
  const alerts = useNetraStore((s) => s.alerts);
  const events = useNetraStore((s) => s.events);
  const applications = useNetraStore((s) => s.applications);
  const websites = useNetraStore((s) => s.websites);
  const recentSearches = useNetraStore((s) => s.recentSearches);
  const addRecentSearch = useNetraStore((s) => s.addRecentSearch);
  const clearRecentSearches = useNetraStore((s) => s.clearRecentSearches);

  const [query, setQuery] = useState('');

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpen(!open);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, setOpen]);

  useEffect(() => {
    if (open) {
      setTimeout(() => inputRef.current?.focus(), 40);
    } else {
      setQuery('');
    }
  }, [open]);

  const results = useMemo<SearchResult[]>(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];

    const matchedDevices: SearchResult[] = devices
      .filter(
        (d) =>
          d.id.toLowerCase().includes(q) ||
          d.hostname.toLowerCase().includes(q) ||
          d.ipAddress.toLowerCase().includes(q) ||
          d.macAddress.toLowerCase().includes(q),
      )
      .slice(0, 5)
      .map((d) => ({
        id: d.id,
        category: 'Devices',
        title: `${d.id} (${d.ipAddress})`,
        subtitle: `${d.os} • ${d.status.toUpperCase()} • Row ${d.labPosition.row} Seat ${d.labPosition.seat}`,
        route: `/devices/${d.id}`,
      }));

    const matchedAlerts: SearchResult[] = alerts
      .filter(
        (a) =>
          a.id.toLowerCase().includes(q) ||
          a.detectionType.toLowerCase().includes(q) ||
          a.deviceId.toLowerCase().includes(q) ||
          a.description.toLowerCase().includes(q) ||
          (a.sourceIndicator?.toLowerCase().includes(q) ?? false),
      )
      .slice(0, 4)
      .map((a) => ({
        id: a.id,
        category: 'Alerts',
        title: `${a.id} — ${a.detectionType}`,
        subtitle: `${a.deviceId} • ${a.status}`,
        route: '/alerts',
        badge: a.severity,
      }));

    const matchedEvents: SearchResult[] = events
      .filter(
        (ev) =>
          ev.id.toLowerCase().includes(q) ||
          ev.deviceId.toLowerCase().includes(q) ||
          ev.description.toLowerCase().includes(q) ||
          ev.source.toLowerCase().includes(q),
      )
      .slice(0, 4)
      .map((ev) => ({
        id: ev.id,
        category: 'Events',
        title: `${ev.id} (${ev.category})`,
        subtitle: `${ev.deviceId} — ${ev.description}`,
        route: '/events',
        badge: ev.severity,
      }));

    const seenApps = new Set<string>();
    const matchedApps: SearchResult[] = applications
      .filter((a) => a.application.toLowerCase().includes(q) || a.processName.toLowerCase().includes(q))
      .filter((a) => {
        if (seenApps.has(a.application)) return false;
        seenApps.add(a.application);
        return true;
      })
      .slice(0, 3)
      .map((a) => ({
        id: a.id,
        category: 'Applications',
        title: a.application,
        subtitle: `Process: ${a.processName} • ${a.deviceId}`,
        route: '/applications',
      }));

    const seenDomains = new Set<string>();
    const matchedDomains: SearchResult[] = websites
      .filter((w) => w.domain.toLowerCase().includes(q) || w.category.toLowerCase().includes(q))
      .filter((w) => {
        if (seenDomains.has(w.domain)) return false;
        seenDomains.add(w.domain);
        return true;
      })
      .slice(0, 4)
      .map((w) => ({
        id: w.id,
        category: 'Domains',
        title: w.domain,
        subtitle: `${w.category} • ${w.classification}`,
        route: '/websites',
      }));

    return [
      ...matchedDevices,
      ...matchedAlerts,
      ...matchedEvents,
      ...matchedApps,
      ...matchedDomains,
    ];
  }, [query, devices, alerts, events, applications, websites]);

  const grouped = useMemo(() => {
    const map = new Map<SearchResult['category'], SearchResult[]>();
    for (const r of results) {
      const list = map.get(r.category) ?? [];
      list.push(r);
      map.set(r.category, list);
    }
    return Array.from(map.entries());
  }, [results]);

  const iconForCategory = (cat: SearchResult['category']) => {
    switch (cat) {
      case 'Devices':
        return <Cpu size={14} color="var(--accent-cyan)" />;
      case 'Alerts':
        return <ShieldAlert size={14} color="var(--status-critical)" />;
      case 'Events':
        return <FileText size={14} color="var(--accent-gold)" />;
      case 'Applications':
        return <AppWindow size={14} color="var(--status-success)" />;
      case 'Domains':
        return <Globe size={14} color="var(--accent-cyan)" />;
    }
  };

  const handleNavigate = (route: string, term: string) => {
    addRecentSearch(term);
    setOpen(false);
    navigate(route);
  };

  return (
    <Modal
      open={open}
      onClose={() => setOpen(false)}
      title="Global SOC Search"
      subtitle="Search endpoints, IPs, alerts, events, applications, and domains (Ctrl+K)"
      size="lg"
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div style={{ position: 'relative' }}>
          <Search
            size={16}
            style={{
              position: 'absolute',
              left: 12,
              top: '50%',
              transform: 'translateY(-50%)',
              color: 'var(--text-muted)',
            }}
          />
          <input
            ref={inputRef}
            className="netra-input"
            style={{ width: '100%', paddingLeft: 38, paddingRight: 38, height: 42 }}
            placeholder="Type hostname, 10.24.10.x, ALT-2026-101, Suricata, github.com..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Clear search"
              style={{
                position: 'absolute',
                right: 10,
                top: '50%',
                transform: 'translateY(-50%)',
                background: 'transparent',
                border: 'none',
                color: 'var(--text-muted)',
              }}
            >
              <X size={15} />
            </button>
          )}
        </div>

        {!query.trim() ? (
          <div>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: 8,
              }}
            >
              <span style={{ fontSize: '0.76rem', color: 'var(--text-secondary)', fontWeight: 600 }}>
                RECENT SEARCHES
              </span>
              {recentSearches.length > 0 && (
                <button
                  type="button"
                  onClick={clearRecentSearches}
                  style={{
                    background: 'transparent',
                    border: 'none',
                    fontSize: '0.74rem',
                    color: 'var(--text-muted)',
                  }}
                >
                  Clear
                </button>
              )}
            </div>
            {recentSearches.length === 0 ? (
              <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                Try searching for LAB-PC-04, 10.24.10.104, Suricata, or relay-node-84.invalid.
              </p>
            ) : (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {recentSearches.map((term) => (
                  <button
                    key={term}
                    type="button"
                    className="netra-btn netra-btn-secondary netra-btn-sm"
                    onClick={() => setQuery(term)}
                  >
                    <Clock size={12} /> {term}
                  </button>
                ))}
              </div>
            )}
          </div>
        ) : results.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '24px 12px', color: 'var(--text-secondary)' }}>
            No matching telemetry records found for &ldquo;{query}&rdquo;.
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {grouped.map(([category, items]) => (
              <div key={category}>
                <div
                  style={{
                    fontSize: '0.72rem',
                    fontWeight: 700,
                    textTransform: 'uppercase',
                    letterSpacing: '0.06em',
                    color: 'var(--text-muted)',
                    marginBottom: 8,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6,
                  }}
                >
                  {iconForCategory(category)}
                  {category} ({items.length})
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {items.map((item) => (
                    <button
                      key={`${item.category}-${item.id}`}
                      type="button"
                      onClick={() => handleNavigate(item.route, query)}
                      style={{
                        textAlign: 'left',
                        background: 'var(--bg-elevated)',
                        border: '1px solid var(--border-subtle)',
                        borderRadius: 'var(--radius-sm)',
                        padding: '10px 12px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 12,
                      }}
                    >
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontWeight: 600, fontSize: '0.85rem' }}>{item.title}</div>
                        <div
                          style={{
                            fontSize: '0.76rem',
                            color: 'var(--text-secondary)',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {item.subtitle}
                        </div>
                      </div>
                      {item.badge && <SeverityBadge severity={item.badge} />}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </Modal>
  );
}
