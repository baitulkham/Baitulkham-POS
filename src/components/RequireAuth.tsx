import { Link, Navigate, useLocation } from 'react-router-dom';
import { PageSkeleton } from './ui';
import { useStore } from '../context/StoreContext';
import { pathFeature } from '../lib/roles';

export function RequireAuth({ children }: { children: React.ReactNode }) {
  const { currentUser, authReady, shopReady, can, dict } = useStore();
  const location = useLocation();

  if (!authReady || (currentUser && !shopReady)) {
    return <PageSkeleton label={dict.loading} />;
  }

  if (!currentUser) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  const feature = pathFeature(location.pathname);
  const allowed =
    location.pathname.startsWith('/users')
      ? can('users') || can('roles')
      : !feature || can(feature);
  if (!allowed) {
    return (
      <div className="panel" style={{ marginTop: '2rem', textAlign: 'center' }}>
        <h2 className="page-title">{dict.accessDenied}</h2>
        <p className="page-sub">{dict.noAccess}</p>
        <Link className="btn btn-primary" to="/" style={{ marginTop: '1rem' }}>
          {dict.dashboard}
        </Link>
      </div>
    );
  }

  return <>{children}</>;
}
