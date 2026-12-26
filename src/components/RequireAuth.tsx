import { Link, Navigate, useLocation } from 'react-router-dom';
import { useStore } from '../context/StoreContext';
import { pathFeature } from '../lib/roles';

export function RequireAuth({ children }: { children: React.ReactNode }) {
  const { currentUser, can, dict } = useStore();
  const location = useLocation();

  if (!currentUser) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  const feature = pathFeature(location.pathname);
  if (feature && !can(feature)) {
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
