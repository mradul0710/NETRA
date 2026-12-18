import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Background,
  Controls,
  MiniMap,
  ReactFlow,
  type Edge,
  type Node,
  type NodeMouseHandler,
  ReactFlowProvider,
  useReactFlow,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { Eye, EyeOff, Layers, Maximize2, RotateCcw, Search, ExternalLink } from 'lucide-react';
import { useNetraStore } from '@/stores/useNetraStore';
import type { EndpointDevice } from '@/types/netra';
import { formatMbps } from '@/utils/format';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge, DeviceStatusBadge, HealthBadge } from '@/components/ui/Badge';

type LayoutMode = 'logical' | 'laboratory';

function TopologyCanvas() {
  const navigate = useNavigate();
  const { fitView } = useReactFlow();
  const devices = useNetraStore((s) => s.devices);

  const [layoutMode, setLayoutMode] = useState<LayoutMode>('laboratory');
  const [searchTerm, setSearchTerm] = useState('');
  const [hideOffline, setHideOffline] = useState(false);
  const [healthFilter, setHealthFilter] = useState<'all' | 'healthy' | 'warning' | 'critical'>('all');
  const [showLabels, setShowLabels] = useState(true);
  const [showTraffic, setShowTraffic] = useState(true);
  const [selectedNodeId, setSelectedNodeId] = useState<string>('NETRA-CORE-SRV');

  const visibleDevices = useMemo(
    () =>
      devices.filter((d) => {
        if (hideOffline && d.status === 'offline') return false;
        if (healthFilter !== 'all' && d.securityHealth !== healthFilter) return false;
        return true;
      }),
    [devices, hideOffline, healthFilter],
  );

  const { nodes, edges } = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();

    const coreNodes: Node[] = [
      {
        id: 'NETRA-CORE-SRV',
        position: { x: 640, y: 20 },
        data: { label: showLabels ? 'NETRA CENTRAL SERVER\n10.24.0.10' : 'SERVER' },
        style: {
          background: '#1B202B',
          color: '#D6B77A',
          border: '2px solid #D6B77A',
          borderRadius: 12,
          padding: 10,
          fontSize: 12,
          fontWeight: 700,
          width: 190,
          textAlign: 'center',
          whiteSpace: 'pre-line',
        },
      },
      {
        id: 'SW-LAB-A',
        position: { x: 320, y: 150 },
        data: { label: showLabels ? 'SW-LAB-A (North Rows A-C)\nVLAN-10' : 'SW-A' },
        style: {
          background: '#151922',
          color: '#36C5F0',
          border: '1.5px solid #36C5F0',
          borderRadius: 10,
          padding: 8,
          fontSize: 11,
          fontWeight: 600,
          width: 185,
          textAlign: 'center',
          whiteSpace: 'pre-line',
        },
      },
      {
        id: 'SW-LAB-B',
        position: { x: 960, y: 150 },
        data: { label: showLabels ? 'SW-LAB-B (South Rows D-E)\nVLAN-20' : 'SW-B' },
        style: {
          background: '#151922',
          color: '#36C5F0',
          border: '1.5px solid #36C5F0',
          borderRadius: 10,
          padding: 8,
          fontSize: 11,
          fontWeight: 600,
          width: 185,
          textAlign: 'center',
          whiteSpace: 'pre-line',
        },
      },
    ];

    const deviceNodes: Node[] = visibleDevices.map((dev, index) => {
      const rowIdx = ['A', 'B', 'C', 'D', 'E'].indexOf(dev.labPosition.row);
      const seatIdx = dev.labPosition.seat - 1;

      const position =
        layoutMode === 'laboratory'
          ? { x: 60 + seatIdx * 135, y: 280 + rowIdx * 92 }
          : {
              x:
                dev.switchId === 'SW-LAB-A'
                  ? 40 + (index % 5) * 125
                  : 760 + (index % 5) * 125,
              y: 280 + Math.floor((index % 25) / 5) * 85,
            };

      const borderColor =
        dev.status === 'offline'
          ? '#666E7D'
          : dev.securityHealth === 'critical'
            ? '#F05B64'
            : dev.securityHealth === 'warning'
              ? '#E8AA48'
              : '#35C98A';

      const isMatched =
        q.length > 0 &&
        (dev.id.toLowerCase().includes(q) || dev.ipAddress.toLowerCase().includes(q));
      const isSelected = dev.id === selectedNodeId;

      return {
        id: dev.id,
        position,
        data: {
          label: showLabels ? `${dev.id}\n${dev.ipAddress}` : dev.id.replace('LAB-', ''),
        },
        style: {
          background: isSelected ? 'rgba(214, 183, 122, 0.18)' : '#101218',
          color: '#F4F5F7',
          border: `1.5px solid ${isMatched || isSelected ? '#D6B77A' : borderColor}`,
          boxShadow: isMatched ? '0 0 0 3px rgba(214, 183, 122, 0.35)' : undefined,
          borderRadius: 8,
          padding: '6px 8px',
          fontSize: 10,
          fontFamily: 'JetBrains Mono, monospace',
          width: 112,
          textAlign: 'center',
          whiteSpace: 'pre-line',
          opacity: q && !isMatched ? 0.32 : 1,
        },
      };
    });

    const coreEdges: Edge[] = [
      {
        id: 'e-srv-a',
        source: 'NETRA-CORE-SRV',
        target: 'SW-LAB-A',
        animated: showTraffic,
        style: { stroke: '#36C5F0', strokeWidth: 2 },
      },
      {
        id: 'e-srv-b',
        source: 'NETRA-CORE-SRV',
        target: 'SW-LAB-B',
        animated: showTraffic,
        style: { stroke: '#36C5F0', strokeWidth: 2 },
      },
    ];

    const deviceEdges: Edge[] = visibleDevices.map((dev) => {
      const highlighted = selectedNodeId === dev.id || selectedNodeId === dev.switchId;
      const stroke =
        dev.status === 'offline'
          ? 'rgba(102, 110, 125, 0.35)'
          : dev.securityHealth === 'critical'
            ? '#F05B64'
            : highlighted
              ? '#D6B77A'
              : 'rgba(54, 197, 240, 0.42)';

      return {
        id: `e-${dev.switchId}-${dev.id}`,
        source: dev.switchId,
        target: dev.id,
        animated: showTraffic && dev.status !== 'offline',
        style: {
          stroke,
          strokeWidth: highlighted ? 2.2 : 1.1,
        },
      };
    });

    return { nodes: [...coreNodes, ...deviceNodes], edges: [...coreEdges, ...deviceEdges] };
  }, [visibleDevices, layoutMode, searchTerm, showLabels, showTraffic, selectedNodeId]);

  const selectedDevice: EndpointDevice | undefined = useMemo(
    () => devices.find((d) => d.id === selectedNodeId),
    [devices, selectedNodeId],
  );

  const onNodeClick: NodeMouseHandler = (_, node) => {
    setSelectedNodeId(node.id);
  };

  return (
    <div className="page-stack">
      <div className="page-header">
        <div>
          <h1 className="page-title">Network Topology</h1>
          <p className="page-subtitle">
            Interactive hierarchical graph: NETRA Central Server → Access Switches → 50 Lab Endpoints
          </p>
        </div>

        <div className="page-actions">
          <div className="netra-tabs">
            <button
              type="button"
              className={`netra-tab ${layoutMode === 'laboratory' ? 'active' : ''}`}
              onClick={() => setLayoutMode('laboratory')}
            >
              Laboratory Rows
            </button>
            <button
              type="button"
              className={`netra-tab ${layoutMode === 'logical' ? 'active' : ''}`}
              onClick={() => setLayoutMode('logical')}
            >
              Logical Switches
            </button>
          </div>
          <Button variant="secondary" onClick={() => fitView({ duration: 350 })}>
            <Maximize2 size={14} /> Fit View
          </Button>
          <Button
            variant="secondary"
            onClick={() => {
              setSearchTerm('');
              setHideOffline(false);
              setHealthFilter('all');
              setShowLabels(true);
              setShowTraffic(true);
              setTimeout(() => fitView({ duration: 300 }), 40);
            }}
          >
            <RotateCcw size={14} /> Reset
          </Button>
        </div>
      </div>

      <div className="filter-bar">
        <div style={{ position: 'relative', flex: '1 1 220px' }}>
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
            placeholder="Highlight node (e.g. LAB-PC-04 or IP)..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        <select
          className="netra-select"
          value={healthFilter}
          onChange={(e) => setHealthFilter(e.target.value as typeof healthFilter)}
          aria-label="Filter topology health"
        >
          <option value="all">All Health States</option>
          <option value="healthy">Healthy Only</option>
          <option value="warning">Warning Only</option>
          <option value="critical">Critical Only</option>
        </select>

        <Button size="sm" variant={hideOffline ? 'primary' : 'secondary'} onClick={() => setHideOffline((v) => !v)}>
          {hideOffline ? <EyeOff size={14} /> : <Eye size={14} />}
          {hideOffline ? 'Offline Hidden' : 'Hide Offline'}
        </Button>

        <Button size="sm" variant={showLabels ? 'cyan' : 'secondary'} onClick={() => setShowLabels((v) => !v)}>
          <Layers size={14} /> {showLabels ? 'Labels On' : 'Labels Compact'}
        </Button>

        <Button size="sm" variant={showTraffic ? 'cyan' : 'secondary'} onClick={() => setShowTraffic((v) => !v)}>
          {showTraffic ? 'Traffic Flow On' : 'Traffic Flow Off'}
        </Button>
      </div>

      <div className="grid-asymmetric">
        <Card>
          <div style={{ height: 560, width: '100%', borderRadius: 10, overflow: 'hidden', background: '#08090D' }}>
            <ReactFlow
              nodes={nodes}
              edges={edges}
              onNodeClick={onNodeClick}
              fitView
              minZoom={0.25}
              maxZoom={1.8}
            >
              <Background color="rgba(214, 183, 122, 0.08)" gap={24} />
              <Controls />
              <MiniMap
                nodeColor={() => '#36C5F0'}
                maskColor="rgba(8, 9, 13, 0.72)"
                style={{ background: '#101218' }}
              />
            </ReactFlow>
          </div>

          {/* Legend */}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginTop: 12 }}>
            <Badge tone="gold" dot>NETRA Core / Selected</Badge>
            <Badge tone="info" dot>Distribution Switches</Badge>
            <Badge tone="success" dot>Healthy Endpoint</Badge>
            <Badge tone="warning" dot>Warning / Degraded</Badge>
            <Badge tone="critical" dot>Critical Alert State</Badge>
            <Badge tone="neutral" dot>Offline Endpoint</Badge>
          </div>
        </Card>

        <Card
          title="Node Inspector"
          subtitle={selectedNodeId}
          action={
            selectedDevice && (
              <Button size="sm" variant="cyan" onClick={() => navigate(`/devices/${selectedDevice.id}`)}>
                Endpoint Details <ExternalLink size={13} />
              </Button>
            )
          }
        >
          {selectedDevice ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <DeviceStatusBadge status={selectedDevice.status} />
                <HealthBadge health={selectedDevice.securityHealth} />
              </div>
              <div style={{ fontSize: '0.84rem', display: 'grid', gap: 8 }}>
                <div>
                  <span style={{ color: 'var(--text-muted)' }}>Hostname: </span>
                  <span className="mono">{selectedDevice.hostname}</span>
                </div>
                <div>
                  <span style={{ color: 'var(--text-muted)' }}>IPv4 / MAC: </span>
                  <span className="mono">
                    {selectedDevice.ipAddress} ({selectedDevice.macAddress})
                  </span>
                </div>
                <div>
                  <span style={{ color: 'var(--text-muted)' }}>Upstream Switch: </span>
                  <span className="mono">{selectedDevice.switchId}</span>
                </div>
                <div>
                  <span style={{ color: 'var(--text-muted)' }}>Traffic: </span>
                  <span className="mono">{formatMbps(selectedDevice.networkUsageMbps)}</span>
                </div>
                <div>
                  <span style={{ color: 'var(--text-muted)' }}>Location: </span>
                  Row {selectedDevice.labPosition.row} • Seat {selectedDevice.labPosition.seat}
                </div>
              </div>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, fontSize: '0.84rem' }}>
              <Badge tone="gold">INFRASTRUCTURE NODE</Badge>
              <div style={{ fontWeight: 600 }}>{selectedNodeId}</div>
              <p style={{ color: 'var(--text-secondary)' }}>
                {selectedNodeId === 'NETRA-CORE-SRV'
                  ? 'Central NETRA aggregation server hosting FastAPI telemetry collectors, correlation engine, and storage.'
                  : 'Managed laboratory access switch routing workstation traffic and mirroring metadata via SPAN port.'}
              </p>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}

export default function NetworkTopologyPage() {
  return (
    <ReactFlowProvider>
      <TopologyCanvas />
    </ReactFlowProvider>
  );
}
