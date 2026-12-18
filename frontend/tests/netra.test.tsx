import { describe, expect, it, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { generateDemoDataset } from '@/data/demoGenerator';
import { validateImportedConfig } from '@/utils/export';
import { useNetraStore } from '@/stores/useNetraStore';
import ConnectedDevicesPage from '@/pages/ConnectedDevicesPage';
import SecurityAlertsPage from '@/pages/SecurityAlertsPage';

describe('NETRA Demo Generator', () => {
  it('generates 50 realistic lab endpoints LAB-PC-01 through LAB-PC-50', () => {
    const data = generateDemoDataset(1_700_000_000_000);
    expect(data.devices).toHaveLength(50);
    expect(data.devices[0]?.id).toBe('LAB-PC-01');
    expect(data.devices[49]?.id).toBe('LAB-PC-50');
    expect(data.alerts.length).toBeGreaterThanOrEqual(8);
    expect(data.events.length).toBeGreaterThanOrEqual(50);
  });
});

describe('NETRA Config Validation', () => {
  it('accepts valid settings JSON and rejects malformed input', () => {
    const ok = validateImportedConfig(
      JSON.stringify({ labName: 'SOC Lab 2', theme: 'dark', simulationIntervalMs: 2500 }),
    );
    expect(ok.valid).toBe(true);
    expect(ok.data?.labName).toBe('SOC Lab 2');

    const bad = validateImportedConfig('{ invalid json');
    expect(bad.valid).toBe(false);

    const invalidRange = validateImportedConfig(JSON.stringify({ simulationIntervalMs: 50 }));
    expect(invalidRange.valid).toBe(false);
  });
});

describe('NETRA Store & Components', () => {
  beforeEach(() => {
    useNetraStore.getState().resetDemoData();
  });

  it('persists alert status and note updates in demo mode', async () => {
    const firstAlert = useNetraStore.getState().alerts[0]!;
    await useNetraStore.getState().updateAlertStatus(firstAlert.id, 'Resolved');
    await useNetraStore.getState().addAlertNote(firstAlert.id, 'Verified authorized academic scan');

    const updated = useNetraStore.getState().alerts.find((a) => a.id === firstAlert.id)!;
    expect(updated.status).toBe('Resolved');
    expect(updated.notes.some((n) => n.content.includes('Verified authorized'))).toBe(true);
  });

  it('filters devices by search query in ConnectedDevicesPage', () => {
    render(
      <MemoryRouter>
        <ConnectedDevicesPage />
      </MemoryRouter>,
    );
    const input = screen.getByPlaceholderText(/Search Device ID/i);
    fireEvent.change(input, { target: { value: 'LAB-PC-24' } });
    expect(screen.getByText('LAB-PC-24')).toBeInTheDocument();
  });

  it('renders and filters SecurityAlertsPage', () => {
    render(
      <MemoryRouter>
        <SecurityAlertsPage />
      </MemoryRouter>,
    );
    expect(screen.getByText('Security Alert Management')).toBeInTheDocument();
    expect(screen.getByText('ALT-2026-101')).toBeInTheDocument();
  });
});
