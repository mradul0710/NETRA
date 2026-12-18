import type {
  AlertStatus,
  AlertType,
  ApplicationActivityRecord,
  DeviceConnectionStatus,
  DomainCategory,
  DomainClassification,
  EndpointDevice,
  EventCategory,
  IntegrationModuleStatus,
  NetraNotification,
  NetworkMetricPoint,
  ProtocolMetric,
  SecurityAlert,
  SecurityEventLog,
  SecurityHealthStatus,
  Severity,
  ThreatIndicator,
  WebsiteActivityRecord,
} from '@/types/netra';

// Mulberry32 deterministic PRNG so demo data is consistent across reloads and views
export function createSeededRng(seed = 20260710): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const OS_PROFILES = [
  { os: 'Windows 11 Enterprise', osVersion: '24H2 (26100.2894)' },
  { os: 'Ubuntu Desktop LTS', osVersion: '24.04.1 LTS' },
  { os: 'Windows 11 Education', osVersion: '23H2 (22631.4602)' },
  { os: 'Debian GNU/Linux', osVersion: '12.8 Bookworm' },
] as const;

const ROWS: Array<'A' | 'B' | 'C' | 'D' | 'E'> = ['A', 'B', 'C', 'D', 'E'];

const APPS = [
  { app: 'Visual Studio Code', proc: 'Code.exe', cat: 'Development' as const },
  { app: 'Google Chrome', proc: 'chrome.exe', cat: 'Browser' as const },
  { app: 'Python 3.13 Runtime', proc: 'python.exe', cat: 'Development' as const },
  { app: 'Wireshark Analyzer', proc: 'wireshark.exe', cat: 'Security' as const },
  { app: 'OpenSSH Client', proc: 'ssh.exe', cat: 'System' as const },
  { app: 'Docker Desktop', proc: 'com.docker.backend', cat: 'Development' as const },
  { app: 'LibreOffice Writer', proc: 'soffice.bin', cat: 'Productivity' as const },
  { app: 'Mozilla Firefox', proc: 'firefox.exe', cat: 'Browser' as const },
  { app: 'PowerShell 7', proc: 'pwsh.exe', cat: 'System' as const },
  { app: 'Unknown Utility Script', proc: 'tmp_sync_agent.exe', cat: 'Unverified' as const },
];

const DOMAINS: Array<{
  domain: string;
  cat: DomainCategory;
  cls: DomainClassification;
}> = [
  { domain: 'github.com', cat: 'Educational', cls: 'Approved' },
  { domain: 'docs.python.org', cat: 'Educational', cls: 'Approved' },
  { domain: 'scholar.google.com', cat: 'Educational', cls: 'Approved' },
  { domain: 'portal.office.com', cat: 'Productivity', cls: 'Approved' },
  { domain: 'stackoverflow.com', cat: 'Educational', cls: 'Approved' },
  { domain: 'npmjs.org', cat: 'Productivity', cls: 'Approved' },
  { domain: 'youtube.com', cat: 'Entertainment', cls: 'Monitored' },
  { domain: 'reddit.com', cat: 'Social Media', cls: 'Monitored' },
  { domain: 'discord.com', cat: 'Social Media', cls: 'Monitored' },
  { domain: 'cdn-telemetry-edge.example', cat: 'Unknown', cls: 'Flagged' },
  { domain: 'relay-node-84.invalid', cat: 'Suspicious', cls: 'Blocked' },
  { domain: 'raw-payload-mirror.example', cat: 'Suspicious', cls: 'Flagged' },
];

export interface GeneratedDemoDataset {
  devices: EndpointDevice[];
  metrics: NetworkMetricPoint[];
  protocols: ProtocolMetric[];
  alerts: SecurityAlert[];
  events: SecurityEventLog[];
  applications: ApplicationActivityRecord[];
  websites: WebsiteActivityRecord[];
  threatIndicators: ThreatIndicator[];
  notifications: NetraNotification[];
  integrations: IntegrationModuleStatus[];
}

export function generateDemoDataset(referenceTimeMs = Date.now()): GeneratedDemoDataset {
  const rng = createSeededRng(420710);

  const devices: EndpointDevice[] = Array.from({ length: 50 }, (_, idx) => {
    const num = idx + 1;
    const padded = String(num).padStart(2, '0');
    const id = `LAB-PC-${padded}`;
    const row = ROWS[Math.floor(idx / 10)] ?? 'E';
    const seat = (idx % 10) + 1;
    const osProfile = OS_PROFILES[idx % OS_PROFILES.length] ?? OS_PROFILES[0];

    // 41 online, 4 degraded, 5 offline deterministically spread
    let status: DeviceConnectionStatus = 'online';
    if ([7, 19, 31, 43, 49].includes(num)) {
      status = 'offline';
    } else if ([4, 14, 27, 38].includes(num)) {
      status = 'degraded';
    }

    let securityHealth: SecurityHealthStatus = 'healthy';
    if (status === 'offline') {
      securityHealth = 'offline';
    } else if ([4, 14, 22].includes(num)) {
      securityHealth = 'critical';
    } else if ([11, 27, 33, 38, 45].includes(num)) {
      securityHealth = 'warning';
    }

    const inbound = status === 'offline' ? 0 : Number((4 + rng() * 68).toFixed(1));
    const outbound = status === 'offline' ? 0 : Number((1.5 + rng() * 34).toFixed(1));
    const cpu =
      status === 'offline'
        ? 0
        : securityHealth === 'critical'
          ? Math.round(72 + rng() * 24)
          : Math.round(14 + rng() * 52);
    const mem = status === 'offline' ? 0 : Math.round(28 + rng() * 58);

    const switchId = num <= 25 ? 'SW-LAB-A' : 'SW-LAB-B';
    const lastSeenOffsetMin = status === 'offline' ? Math.round(45 + rng() * 360) : Math.round(rng() * 2);
    const lastSeen = new Date(referenceTimeMs - lastSeenOffsetMin * 60_000).toISOString();

    const macTailA = (0x10 + Math.floor(num / 16)).toString(16).padStart(2, '0');
    const macTailB = ((num * 7) % 255).toString(16).padStart(2, '0');

    return {
      id,
      hostname: `${id.toLowerCase()}.lab.netra.local`,
      ipAddress: `10.24.10.${100 + num}`,
      macAddress: `3C:7C:3F:A4:${macTailA.toUpperCase()}:${macTailB.toUpperCase()}`,
      os: osProfile.os,
      osVersion: osProfile.osVersion,
      agentVersion: 'netra-agent-2.4.1 (demo)',
      switchId,
      vlan: row <= 'C' ? 'VLAN-10-LAB-NORTH' : 'VLAN-20-LAB-SOUTH',
      status,
      securityHealth,
      cpuUsage: cpu,
      memoryUsage: mem,
      diskUsage: status === 'offline' ? 0 : Math.round(32 + rng() * 48),
      networkUsageMbps: Number((inbound + outbound).toFixed(1)),
      inboundMbps: inbound,
      outboundMbps: outbound,
      uptimeHours: status === 'offline' ? 0 : Math.round(6 + rng() * 140),
      lastSeen,
      alertCount: 0,
      labPosition: {
        row,
        seat,
        zone: row <= 'C' ? 'North Wing (Glass Partition)' : 'South Wing (Window Side)',
        isDemoMapping: true,
      },
      history: [
        {
          id: `HIST-${id}-1`,
          timestamp: new Date(referenceTimeMs - 180 * 60_000).toISOString(),
          event: 'Telemetry Check-in',
          details: `Authorized endpoint heartbeat registered on ${switchId}`,
          actor: 'Endpoint Agent',
        },
        {
          id: `HIST-${id}-2`,
          timestamp: new Date(referenceTimeMs - 65 * 60_000).toISOString(),
          event: 'Inventory Sync',
          details: `Verified OS patch level ${osProfile.osVersion}`,
          actor: 'NETRA Core',
        },
      ],
      source: 'demo',
    };
  });

  // 24 historical points (15-min intervals over last 6h)
  const metrics: NetworkMetricPoint[] = Array.from({ length: 24 }, (_, idx) => {
    const ts = new Date(referenceTimeMs - (23 - idx) * 15 * 60_000);
    const wave = Math.sin(idx * 0.45) * 140;
    const inbound = Math.max(210, Number((640 + wave + rng() * 180).toFixed(1)));
    const outbound = Math.max(95, Number((280 + wave * 0.55 + rng() * 95).toFixed(1)));
    return {
      timestamp: ts.toISOString(),
      label: ts.toTimeString().slice(0, 5),
      inboundMbps: inbound,
      outboundMbps: outbound,
      totalMbps: Number((inbound + outbound).toFixed(1)),
      activeConnections: Math.round(920 + rng() * 480),
      packetLossPct: Number((0.02 + rng() * 0.14).toFixed(2)),
      anomalyScore: Number((idx === 19 ? 0.82 : 0.08 + rng() * 0.24).toFixed(2)),
    };
  });

  const protocols: ProtocolMetric[] = [
    { protocol: 'HTTPS', bytesMB: 18420, sharePct: 64.2, connections: 4820 },
    { protocol: 'DNS', bytesMB: 2140, sharePct: 7.5, connections: 9310 },
    { protocol: 'SSH', bytesMB: 2890, sharePct: 10.1, connections: 640 },
    { protocol: 'SMB', bytesMB: 2460, sharePct: 8.6, connections: 410 },
    { protocol: 'RDP', bytesMB: 1410, sharePct: 4.9, connections: 112 },
    { protocol: 'NTP', bytesMB: 340, sharePct: 1.2, connections: 890 },
    { protocol: 'ICMP', bytesMB: 290, sharePct: 1.0, connections: 530 },
    { protocol: 'OTHER', bytesMB: 720, sharePct: 2.5, connections: 290 },
  ];

  const alertSpecs: Array<{
    deviceIdx: number;
    type: AlertType;
    sev: Severity;
    status: AlertStatus;
    source: SecurityAlert['source'];
    desc: string;
    indicator?: string;
  }> = [
    {
      deviceIdx: 3, // LAB-PC-04
      type: 'Suspicious outbound connection',
      sev: 'critical',
      status: 'Investigating',
      source: 'Suricata IDS',
      desc: 'Repeated TLS handshakes to uncategorized external relay 198.51.100.44:8443 outside approved academic CIDR.',
      indicator: '198.51.100.44',
    },
    {
      deviceIdx: 13, // LAB-PC-14
      type: 'Blacklisted domain',
      sev: 'critical',
      status: 'New',
      source: 'NETRA Correlation',
      desc: 'DNS query observed for demo watchlist domain relay-node-84.invalid from workstation browser process.',
      indicator: 'relay-node-84.invalid',
    },
    {
      deviceIdx: 21, // LAB-PC-22
      type: 'Suspicious application',
      sev: 'high',
      status: 'New',
      source: 'Wazuh Agent',
      desc: 'Unverified binary tmp_sync_agent.exe launched from user temporary directory with sustained outbound socket.',
      indicator: 'tmp_sync_agent.exe',
    },
    {
      deviceIdx: 10, // LAB-PC-11
      type: 'Repeated failed connections',
      sev: 'high',
      status: 'Investigating',
      source: 'Wazuh Agent',
      desc: '18 consecutive failed SSH authentication attempts targeting internal lab gateway 10.24.10.1 within 90 seconds.',
      indicator: '10.24.10.1:22',
    },
    {
      deviceIdx: 26, // LAB-PC-27
      type: 'Unusual traffic pattern',
      sev: 'medium',
      status: 'New',
      source: 'Suricata IDS',
      desc: 'Outbound upload burst exceeded 3.4x rolling baseline for North Wing workstation during off-peak window.',
    },
    {
      deviceIdx: 32, // LAB-PC-33
      type: 'Endpoint health warning',
      sev: 'medium',
      status: 'New',
      source: 'Endpoint Telemetry',
      desc: 'Sustained CPU saturation (>88%) and memory pressure detected for 15 minutes.',
    },
    {
      deviceIdx: 37, // LAB-PC-38
      type: 'Unexpected network activity',
      sev: 'medium',
      status: 'Resolved',
      source: 'Suricata IDS',
      desc: 'Peer-to-peer mDNS/UDP multicast spike traced to authorized Docker container bridge rebuild.',
    },
    {
      deviceIdx: 44, // LAB-PC-45
      type: 'Unauthorized device detected',
      sev: 'high',
      status: 'False Positive',
      source: 'NETRA Correlation',
      desc: 'Unrecognized MAC address flagged on SW-LAB-B port 21; verified as newly provisioned lab printer.',
    },
    {
      deviceIdx: 1,
      type: 'Endpoint health warning',
      sev: 'low',
      status: 'Resolved',
      source: 'Endpoint Telemetry',
      desc: 'Disk utilization crossed 78% threshold during container lab exercise.',
    },
    {
      deviceIdx: 15,
      type: 'Unexpected network activity',
      sev: 'info',
      status: 'Resolved',
      source: 'NETRA Correlation',
      desc: 'Scheduled OS package update mirror burst completed within policy.',
    },
  ];

  const alerts: SecurityAlert[] = alertSpecs.map((spec, idx) => {
    const dev = devices[spec.deviceIdx] ?? devices[0]!;
    dev.alertCount += spec.status === 'Resolved' || spec.status === 'False Positive' ? 0 : 1;
    const createdAt = new Date(referenceTimeMs - (idx * 22 + 4) * 60_000).toISOString();
    const id = `ALT-2026-${String(101 + idx).padStart(3, '0')}`;

    return {
      id,
      deviceId: dev.id,
      hostname: dev.hostname,
      source: spec.source,
      detectionType: spec.type,
      severity: spec.sev,
      timestamp: createdAt,
      description: spec.desc,
      status: spec.status,
      assignedAnalyst:
        spec.status === 'Investigating'
          ? 'Mradul Sharma (SOC)'
          : spec.status === 'Resolved'
            ? 'Lab NetOps'
            : 'Unassigned',
      sourceIndicator: spec.indicator,
      notes:
        spec.status === 'Investigating'
          ? [
              {
                id: `NOTE-${idx}-1`,
                author: 'Mradul Sharma',
                timestamp: new Date(referenceTimeMs - 10 * 60_000).toISOString(),
                content: 'Correlating socket metadata with workstation process inventory and switch port counters.',
              },
            ]
          : [],
      timeline: [
        {
          id: `TL-${idx}-1`,
          timestamp: createdAt,
          action: `Alert triggered by ${spec.source}`,
          actor: 'NETRA Detection Engine',
        },
        ...(spec.status !== 'New'
          ? [
              {
                id: `TL-${idx}-2`,
                timestamp: new Date(referenceTimeMs - 8 * 60_000).toISOString(),
                action: `Status updated to ${spec.status}`,
                actor: 'Mradul Sharma',
              },
            ]
          : []),
      ],
    };
  });

  const categories: EventCategory[] = [
    'Network',
    'Authentication',
    'Process',
    'DNS / Domain',
    'Endpoint Health',
    'Policy',
  ];

  const events: SecurityEventLog[] = Array.from({ length: 65 }, (_, idx) => {
    const dev = devices[Math.floor(rng() * devices.length)] ?? devices[0]!;
    const cat = categories[idx % categories.length] ?? 'Network';
    const sevRoll = rng();
    const severity: Severity =
      sevRoll > 0.92
        ? 'critical'
        : sevRoll > 0.8
          ? 'high'
          : sevRoll > 0.55
            ? 'medium'
            : sevRoll > 0.25
              ? 'low'
              : 'info';
    const ts = new Date(referenceTimeMs - idx * 4 * 60_000).toISOString();

    const descriptions: Record<EventCategory, string> = {
      Network: `TLS session established from ${dev.ipAddress} to approved research gateway over port 443`,
      Authentication: `Interactive workstation session verified via institutional directory on ${dev.id}`,
      Process: `Authorized runtime process spawned under student workspace profile on ${dev.id}`,
      'DNS / Domain': `DNS AAAA/A lookup resolved via lab recursive resolver for ${DOMAINS[idx % DOMAINS.length]?.domain}`,
      'Endpoint Health': `Telemetry heartbeat: CPU ${dev.cpuUsage}%, Memory ${dev.memoryUsage}% on ${dev.id}`,
      Policy: `Endpoint compliance check verified firewall profile active on ${dev.id}`,
    };

    return {
      id: `EVT-${String(9000 + idx)}`,
      timestamp: ts,
      deviceId: dev.id,
      hostname: dev.hostname,
      category: cat,
      source: cat === 'Network' || cat === 'DNS / Domain' ? 'Suricata Metadata (Demo)' : 'Endpoint Telemetry (Demo)',
      severity,
      description: descriptions[cat],
      metadata: {
        ip: dev.ipAddress,
        switch: dev.switchId,
        vlan: dev.vlan,
      },
    };
  });

  const applications: ApplicationActivityRecord[] = Array.from({ length: 48 }, (_, idx) => {
    const dev = devices[idx % 45] ?? devices[0]!;
    const appDef = APPS[idx % APPS.length] ?? APPS[0]!;
    const running = idx % 3 !== 0 && dev.status !== 'offline';
    const duration = Math.round(12 + rng() * 165);
    const start = new Date(referenceTimeMs - (duration + idx * 5) * 60_000);
    const end = running ? null : new Date(start.getTime() + duration * 60_000);

    return {
      id: `APP-${String(300 + idx)}`,
      deviceId: dev.id,
      hostname: dev.hostname,
      application: appDef.app,
      processName: appDef.proc,
      category: appDef.cat,
      startTime: start.toISOString(),
      endTime: end ? end.toISOString() : null,
      durationMinutes: duration,
      status: running ? 'Running' : 'Stopped',
      cpuAvgPct: Number((2 + rng() * 28).toFixed(1)),
    };
  });

  const websites: WebsiteActivityRecord[] = Array.from({ length: 56 }, (_, idx) => {
    const dev = devices[(idx * 3) % 45] ?? devices[0]!;
    const dom = DOMAINS[idx % DOMAINS.length] ?? DOMAINS[0]!;
    const ts = new Date(referenceTimeMs - idx * 7 * 60_000).toISOString();

    return {
      id: `WEB-${String(500 + idx)}`,
      deviceId: dev.id,
      hostname: dev.hostname,
      domain: dom.domain,
      timestamp: ts,
      durationMinutes: dom.cls === 'Blocked' ? null : Math.round(2 + rng() * 44),
      category: dom.cat,
      classification: dom.cls,
      tlsSniOnly: true,
      requestCount: Math.round(4 + rng() * 110),
    };
  });

  const threatIndicators: ThreatIndicator[] = [
    {
      id: 'IOC-001',
      indicator: '198.51.100.44',
      type: 'IPv4',
      category: 'C2 / Suspicious Outbound Relay (RFC 5737 Demo)',
      reputation: 'Malicious',
      confidence: 92,
      source: 'NETRA Demo Threat Feed',
      firstSeen: new Date(referenceTimeMs - 48 * 3600_000).toISOString(),
      lastSeen: new Date(referenceTimeMs - 4 * 60_000).toISOString(),
      correlatedAlerts: 1,
      affectedDevices: ['LAB-PC-04'],
      isDemoIndicator: true,
    },
    {
      id: 'IOC-002',
      indicator: 'relay-node-84.invalid',
      type: 'Domain',
      category: 'Unapproved Tunneling Endpoint (Demo)',
      reputation: 'Malicious',
      confidence: 89,
      source: 'NETRA Demo DNS Blocklist',
      firstSeen: new Date(referenceTimeMs - 14 * 3600_000).toISOString(),
      lastSeen: new Date(referenceTimeMs - 18 * 60_000).toISOString(),
      correlatedAlerts: 1,
      affectedDevices: ['LAB-PC-14'],
      isDemoIndicator: true,
    },
    {
      id: 'IOC-003',
      indicator: 'raw-payload-mirror.example',
      type: 'Domain',
      category: 'Unverified Script Hosting (RFC 2606 Demo)',
      reputation: 'Suspicious',
      confidence: 74,
      source: 'Suricata Demo Ruleset',
      firstSeen: new Date(referenceTimeMs - 72 * 3600_000).toISOString(),
      lastSeen: new Date(referenceTimeMs - 55 * 60_000).toISOString(),
      correlatedAlerts: 1,
      affectedDevices: ['LAB-PC-22', 'LAB-PC-27'],
      isDemoIndicator: true,
    },
    {
      id: 'IOC-004',
      indicator: 'cdn-telemetry-edge.example',
      type: 'Domain',
      category: 'Unknown Telemetry Collector (Demo)',
      reputation: 'Watchlist',
      confidence: 58,
      source: 'Lab DNS Telemetry',
      firstSeen: new Date(referenceTimeMs - 96 * 3600_000).toISOString(),
      lastSeen: new Date(referenceTimeMs - 90 * 60_000).toISOString(),
      correlatedAlerts: 0,
      affectedDevices: ['LAB-PC-11', 'LAB-PC-33'],
      isDemoIndicator: true,
    },
    {
      id: 'IOC-005',
      indicator: '203.0.113.19',
      type: 'IPv4',
      category: 'Port Scan Probe Source (RFC 5737 Demo)',
      reputation: 'Suspicious',
      confidence: 81,
      source: 'Perimeter Gateway Log (Demo)',
      firstSeen: new Date(referenceTimeMs - 24 * 3600_000).toISOString(),
      lastSeen: new Date(referenceTimeMs - 110 * 60_000).toISOString(),
      correlatedAlerts: 0,
      affectedDevices: ['LAB-PC-38'],
      isDemoIndicator: true,
    },
  ];

  const notifications: NetraNotification[] = [
    {
      id: 'NTF-001',
      title: 'Critical Outbound Anomaly on LAB-PC-04',
      message: 'Suricata demo rule flagged repeated TLS traffic to 198.51.100.44:8443.',
      severity: 'critical',
      timestamp: alerts[0]?.timestamp ?? new Date(referenceTimeMs).toISOString(),
      read: false,
      alertId: 'ALT-2026-101',
      route: '/alerts',
    },
    {
      id: 'NTF-002',
      title: 'Blacklisted Domain Query on LAB-PC-14',
      message: 'DNS lookup matched demo indicator relay-node-84.invalid.',
      severity: 'critical',
      timestamp: alerts[1]?.timestamp ?? new Date(referenceTimeMs).toISOString(),
      read: false,
      alertId: 'ALT-2026-102',
      route: '/alerts',
    },
    {
      id: 'NTF-003',
      title: 'Unverified Executable on LAB-PC-22',
      message: 'Wazuh demo collector reported tmp_sync_agent.exe execution.',
      severity: 'high',
      timestamp: alerts[2]?.timestamp ?? new Date(referenceTimeMs).toISOString(),
      read: false,
      alertId: 'ALT-2026-103',
      route: '/alerts',
    },
    {
      id: 'NTF-004',
      title: '5 Endpoints Offline in South/North Rows',
      message: 'LAB-PC-07, LAB-PC-19, LAB-PC-31, LAB-PC-43, LAB-PC-49 have missed heartbeat.',
      severity: 'medium',
      timestamp: new Date(referenceTimeMs - 40 * 60_000).toISOString(),
      read: true,
      route: '/devices',
    },
  ];

  const integrations: IntegrationModuleStatus[] = [
    {
      id: 'wazuh',
      name: 'Wazuh Manager & Agents',
      role: 'Endpoint Security, File Integrity & Host Alerting',
      status: 'not-configured',
      endpoint: 'https://wazuh-manager.internal:55000',
      authMethod: 'JWT Token via Basic Auth (/security/user/authenticate)',
      capabilities: [
        'Authorized endpoint inventory synchronization',
        'Process & authentication log correlation',
        'Vulnerability & CIS benchmark posture',
      ],
      notes: 'Requires institutional Wazuh Manager credentials configured in backend .env (WAZUH_ENABLED=true).',
    },
    {
      id: 'suricata',
      name: 'Suricata IDS / NSM',
      role: 'Network Intrusion Detection & EVE JSON Metadata',
      status: 'not-configured',
      endpoint: '/var/log/suricata/eve.json (SPAN / TAP Mirror)',
      authMethod: 'Local read-only collector or Filebeat mTLS pipeline',
      capabilities: [
        'Protocol metadata & TLS SNI inspection (no payload decryption)',
        'Anomaly & signature alert ingestion',
        'Flow byte counters per lab subnet',
      ],
      notes: 'Requires mirror/SPAN port on laboratory switch and authorized EVE JSON collector.',
    },
    {
      id: 'nmap',
      name: 'Nmap Asset Reconciliation',
      role: 'Scheduled Authorized Laboratory Asset Discovery',
      status: 'not-configured',
      endpoint: 'Authorized CIDR: 10.24.10.0/24',
      authMethod: 'Backend privileged runner restricted to allowlisted lab CIDRs',
      capabilities: [
        'Compare active IP/MAC leases against registered lab PCs',
        'Detect rogue / unauthorized hardware on lab VLANs',
      ],
      notes: 'Disabled by default. Never scans outside explicitly allowlisted institutional CIDRs.',
    },
    {
      id: 'endpoint',
      name: 'NETRA Endpoint Telemetry Agent',
      role: 'CPU, Memory, Interface & Approved Process Metrics',
      status: 'standby',
      endpoint: 'POST /api/v1/ingest/telemetry',
      authMethod: 'HMAC-SHA256 / Bearer Device Certificate',
      capabilities: [
        'Real-time resource utilization telemetry',
        'Approved application session start/stop events',
        'Privacy-preserving operational health metrics',
      ],
      notes: 'FastAPI ingestion schema ready; currently running simulated data in Demo Mode.',
    },
  ];

  return {
    devices,
    metrics,
    protocols,
    alerts,
    events,
    applications,
    websites,
    threatIndicators,
    notifications,
    integrations,
  };
}
