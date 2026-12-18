import type { ReactNode } from 'react';
import './ui.css';

interface CardProps {
  title?: ReactNode;
  subtitle?: ReactNode;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
  onClick?: () => void;
}

export function Card({ title, subtitle, action, children, className = '', onClick }: CardProps) {
  return (
    <section
      className={`netra-card ${onClick ? 'interactive' : ''} ${className}`.trim()}
      onClick={onClick}
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      onKeyDown={
        onClick
          ? (e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onClick();
              }
            }
          : undefined
      }
    >
      {(title || action) && (
        <div className="netra-card-header">
          <div>
            {title && <h3 className="netra-card-title">{title}</h3>}
            {subtitle && <p className="netra-card-subtitle">{subtitle}</p>}
          </div>
          {action && <div onClick={(e) => e.stopPropagation()}>{action}</div>}
        </div>
      )}
      {children}
    </section>
  );
}
