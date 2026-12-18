import { Component, type ErrorInfo, type ReactNode } from 'react';
import { ShieldAlert, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/Button';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message || 'Unexpected rendering failure.' };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('[NETRA ErrorBoundary]', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          style={{
            minHeight: '50vh',
            display: 'grid',
            placeItems: 'center',
            padding: 32,
          }}
        >
          <div
            className="netra-card"
            style={{ maxWidth: 480, textAlign: 'center', borderColor: 'rgba(240,91,100,0.4)' }}
          >
            <ShieldAlert size={34} color="var(--status-critical)" style={{ marginBottom: 12 }} />
            <h3>View Encountered an Error</h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', margin: '8px 0 16px' }}>
              {this.state.message}
            </p>
            <Button
              variant="primary"
              onClick={() => this.setState({ hasError: false, message: '' })}
            >
              <RotateCcw size={14} /> Recover View
            </Button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
