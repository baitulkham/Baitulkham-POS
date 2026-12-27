export function Skeleton({
  className = '',
  variant = 'line',
}: {
  className?: string;
  variant?: 'line' | 'title' | 'card' | 'metric' | 'avatar' | 'chip';
}) {
  return <span className={`skeleton skeleton-${variant}${className ? ` ${className}` : ''}`} aria-hidden="true" />;
}

export function PageSkeleton({ label }: { label: string }) {
  return (
    <div className="page-skeleton" role="status" aria-live="polite" aria-label={label}>
      <div className="page-skeleton-head">
        <Skeleton variant="title" />
        <Skeleton variant="chip" />
      </div>
      <div className="page-skeleton-metrics">
        <Skeleton variant="metric" />
        <Skeleton variant="metric" />
        <Skeleton variant="metric" />
        <Skeleton variant="metric" />
      </div>
      <div className="page-skeleton-grid">
        <Skeleton variant="card" />
        <Skeleton variant="card" />
        <Skeleton variant="card" />
      </div>
      <div className="panel page-skeleton-table">
        <Skeleton variant="title" />
        <Skeleton />
        <Skeleton />
        <Skeleton />
        <Skeleton />
      </div>
    </div>
  );
}

export function LoginSkeleton({ label }: { label: string }) {
  return (
    <div className="login-stage">
      <div className="login-card panel form-grid stitch" role="status" aria-live="polite" aria-label={label}>
        <div className="login-brand">
          <Skeleton variant="avatar" />
          <Skeleton variant="chip" />
        </div>
        <Skeleton variant="title" />
        <Skeleton variant="card" />
        <Skeleton variant="card" />
        <Skeleton variant="card" />
        <Skeleton />
        <Skeleton variant="chip" />
      </div>
    </div>
  );
}

export function TableSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div className="table-skeleton" aria-hidden="true">
      {Array.from({ length: rows }, (_, index) => (
        <Skeleton key={index} />
      ))}
    </div>
  );
}
