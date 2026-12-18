import './ui.css';

export function Skeleton({ height = 18, width = '100%' }: { height?: number; width?: string | number }) {
  return <div className="netra-skeleton" style={{ height, width }} aria-hidden="true" />;
}
