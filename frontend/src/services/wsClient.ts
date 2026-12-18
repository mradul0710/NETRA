export type WsEventType =
  | 'device.status'
  | 'network.metric'
  | 'security.alert'
  | 'security.event'
  | 'system.health';

export interface WsMonitoringEnvelope<T = unknown> {
  type: WsEventType;
  timestamp: string;
  source: 'backend-ws';
  payload: T;
}

export interface WsClientCallbacks {
  onOpen: () => void;
  onClose: (reason: string) => void;
  onError: (message: string) => void;
  onMessage: (event: WsMonitoringEnvelope) => void;
  onReconnectScheduled: (attempt: number, delayMs: number) => void;
}

export class NetraWebSocketClient {
  private socket: WebSocket | null = null;
  private url: string;
  private callbacks: WsClientCallbacks;
  private reconnectAttempt = 0;
  private reconnectTimer: number | null = null;
  private manuallyClosed = false;

  constructor(url: string, callbacks: WsClientCallbacks) {
    this.url = url;
    this.callbacks = callbacks;
  }

  connect(): void {
    this.manuallyClosed = false;
    this.clearReconnectTimer();

    try {
      this.socket = new WebSocket(this.url);
    } catch (err) {
      this.callbacks.onError(
        err instanceof Error ? err.message : 'Failed to initialize WebSocket connection.',
      );
      this.scheduleReconnect();
      return;
    }

    this.socket.onopen = () => {
      this.reconnectAttempt = 0;
      this.callbacks.onOpen();
    };

    this.socket.onmessage = (msg) => {
      try {
        const parsed = JSON.parse(String(msg.data)) as WsMonitoringEnvelope;
        if (parsed && parsed.type) {
          this.callbacks.onMessage(parsed);
        }
      } catch {
        // Ignore malformed non-JSON frames safely
      }
    };

    this.socket.onerror = () => {
      this.callbacks.onError('WebSocket transport error (backend may be offline).');
    };

    this.socket.onclose = (ev) => {
      const reason = ev.reason || `Socket closed (code ${ev.code})`;
      this.callbacks.onClose(reason);
      if (!this.manuallyClosed) {
        this.scheduleReconnect();
      }
    };
  }

  disconnect(): void {
    this.manuallyClosed = true;
    this.clearReconnectTimer();
    if (this.socket) {
      this.socket.close(1000, 'Client disconnected');
      this.socket = null;
    }
  }

  private scheduleReconnect(): void {
    if (this.reconnectAttempt >= 6) {
      this.callbacks.onError('Max WebSocket reconnect attempts reached. Switch to Demo Mode or verify backend.');
      return;
    }
    const delayMs = Math.min(30_000, 1500 * Math.pow(2, this.reconnectAttempt));
    this.reconnectAttempt += 1;
    this.callbacks.onReconnectScheduled(this.reconnectAttempt, delayMs);
    this.reconnectTimer = window.setTimeout(() => {
      if (!this.manuallyClosed) {
        this.connect();
      }
    }, delayMs);
  }

  private clearReconnectTimer(): void {
    if (this.reconnectTimer !== null) {
      window.clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
  }
}
