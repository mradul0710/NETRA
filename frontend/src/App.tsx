import { lazy, Suspense, useEffect, type ReactNode } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MotionConfig } from 'motion/react';
import { useNetraStore } from '@/stores/useNetraStore';
import { AppShell } from '@/layouts/AppShell';
import { ErrorBoundary } from '@/components/ui/ErrorBoundary';
import { Skeleton } from '@/components/ui/Skeleton';

const OverviewPage = lazy(() => import('@/pages/OverviewPage'));
const LiveMonitoringPage = lazy(() => import('@/pages/LiveMonitoringPage'));
const LaboratoryPage = lazy(() => import('@/pages/LaboratoryPage'));
const ConnectedDevicesPage = lazy(() => import('@/pages/ConnectedDevicesPage'));
const DeviceDetailPage = lazy(() => import('@/pages/DeviceDetailPage'));
const NetworkTopologyPage = lazy(() => import('@/pages/NetworkTopologyPage'));
const NetworkTrafficPage = lazy(() => import('@/pages/NetworkTrafficPage'));
const ApplicationActivityPage = lazy(() => import('@/pages/ApplicationActivityPage'));
const WebsiteActivityPage = lazy(() => import('@/pages/WebsiteActivityPage'));
const SecurityAlertsPage = lazy(() => import('@/pages/SecurityAlertsPage'));
const EventLogsPage = lazy(() => import('@/pages/EventLogsPage'));
const ThreatIntelligencePage = lazy(() => import('@/pages/ThreatIntelligencePage'));
const ReportsPage = lazy(() => import('@/pages/ReportsPage'));
const IntegrationsPage = lazy(() => import('@/pages/IntegrationsPage'));
const SettingsPage = lazy(() => import('@/pages/SettingsPage'));
const LoginPage = lazy(() => import('@/pages/LoginPage'));

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 15_000,
      retry: 1,
    },
  },
});

function PageLoader() {
  return (
    <div className="page-stack">
      <Skeleton height={38} width="32%" />
      <div className="grid-kpi">
        <Skeleton height={110} />
        <Skeleton height={110} />
        <Skeleton height={110} />
        <Skeleton height={110} />
      </div>
      <Skeleton height={280} />
    </div>
  );
}

function ProtectedShell({ children }: { children: ReactNode }) {
  const user = useNetraStore((s) => s.user);
  if (!user) {
    return <Navigate to="/login" replace />;
  }
  return <AppShell>{children}</AppShell>;
}

function SimulationTicker() {
  const dataMode = useNetraStore((s) => s.dataMode);
  const simulationRunning = useNetraStore((s) => s.simulationRunning);
  const intervalMs = useNetraStore((s) => s.settings.simulationIntervalMs);
  const speed = useNetraStore((s) => s.settings.simulationSpeed);
  const tickSimulation = useNetraStore((s) => s.tickSimulation);

  useEffect(() => {
    if (dataMode !== 'demo' || !simulationRunning) return;
    const effectiveDelay = Math.max(650, Math.round(intervalMs / speed));
    const timer = window.setInterval(() => {
      tickSimulation();
    }, effectiveDelay);
    return () => window.clearInterval(timer);
  }, [dataMode, simulationRunning, intervalMs, speed, tickSimulation]);

  return null;
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <MotionConfig reducedMotion="user">
        <BrowserRouter>
          <SimulationTicker />
          <ErrorBoundary>
            <Suspense fallback={<div style={{ padding: 24 }}><PageLoader /></div>}>
              <Routes>
                <Route path="/login" element={<LoginPage />} />
                <Route
                  path="/*"
                  element={
                    <ProtectedShell>
                      <ErrorBoundary>
                        <Suspense fallback={<PageLoader />}>
                          <Routes>
                            <Route path="/" element={<OverviewPage />} />
                            <Route path="/monitoring" element={<LiveMonitoringPage />} />
                            <Route path="/laboratory" element={<LaboratoryPage />} />
                            <Route path="/devices" element={<ConnectedDevicesPage />} />
                            <Route path="/devices/:deviceId" element={<DeviceDetailPage />} />
                            <Route path="/topology" element={<NetworkTopologyPage />} />
                            <Route path="/traffic" element={<NetworkTrafficPage />} />
                            <Route path="/applications" element={<ApplicationActivityPage />} />
                            <Route path="/websites" element={<WebsiteActivityPage />} />
                            <Route path="/alerts" element={<SecurityAlertsPage />} />
                            <Route path="/events" element={<EventLogsPage />} />
                            <Route path="/threat-intel" element={<ThreatIntelligencePage />} />
                            <Route path="/reports" element={<ReportsPage />} />
                            <Route path="/integrations" element={<IntegrationsPage />} />
                            <Route path="/settings" element={<SettingsPage />} />
                            <Route path="*" element={<Navigate to="/" replace />} />
                          </Routes>
                        </Suspense>
                      </ErrorBoundary>
                    </ProtectedShell>
                  }
                />
              </Routes>
            </Suspense>
          </ErrorBoundary>
        </BrowserRouter>
      </MotionConfig>
    </QueryClientProvider>
  );
}
