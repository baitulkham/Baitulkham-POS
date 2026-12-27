import { useEffect, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { Check, Lock } from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo';
import { Field, LoginSkeleton } from '../components/ui';
import { useStore } from '../context/StoreContext';
import { fetchLoginUsers } from '../lib/api';
import { roleLabel } from '../lib/roles';
import type { LoginUser } from '../lib/types';

function initials(name: string) {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}

export function Login() {
  const { dict, lang, setLang, login, currentUser, authReady, shopReady } = useStore();
  const navigate = useNavigate();
  const [users, setUsers] = useState<LoginUser[]>([]);
  const [userId, setUserId] = useState('');
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [usersReady, setUsersReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetchLoginUsers()
      .then((list) => {
        if (cancelled) return;
        setUsers(list);
        setUserId((prev) => prev || list[0]?.id || '');
        setUsersReady(true);
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : dict.apiError);
          setUsersReady(true);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [dict.apiError]);

  if (!authReady || !usersReady || (currentUser && !shopReady)) {
    return <LoginSkeleton label={dict.loading} />;
  }

  if (currentUser) return <Navigate to="/" replace />;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy || !userId) return;
    setBusy(true);
    setError('');
    const res = await login(userId, pin);
    setBusy(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    navigate('/');
  };

  return (
    <div className="login-stage">
      <form className="login-card panel form-grid stitch" onSubmit={(e) => void submit(e)}>
        <div className="login-brand">
          <BrandLogo />
          <div className="lang-toggle compact">
            <button type="button" className={lang === 'en' ? 'active' : ''} onClick={() => setLang('en')}>
              English
            </button>
            <button type="button" className={lang === 'easy' ? 'active' : ''} onClick={() => setLang('easy')}>
              اردو
            </button>
          </div>
        </div>
        <h2 className="page-title" style={{ fontSize: '1.45rem' }}>
          {dict.loginTitle}
        </h2>

        <div className="login-users">
          {users.map((user) => {
            const active = user.id === userId;
            return (
              <button
                key={user.id}
                type="button"
                className={`login-user${active ? ' active' : ''}`}
                onClick={() => setUserId(user.id)}
              >
                <span className="avatar">{initials(user.name)}</span>
                <span>
                  <strong>{user.name}</strong>
                  <small>
                    {roleLabel(
                      lang === 'easy' && user.roleNameUr
                        ? { name: user.roleName, nameUr: user.roleNameUr }
                        : user.roleName || user.role,
                      lang === 'easy',
                    )}
                  </small>
                </span>
                {active ? <Check className="login-check" size={18} /> : null}
              </button>
            );
          })}
        </div>

        <Field label={dict.pin}>
          <div className="pin-wrap">
            <input
              type="password"
              inputMode="numeric"
              value={pin}
              onChange={(e) => setPin(e.target.value)}
              placeholder="••••"
              autoFocus
            />
            <Lock size={16} />
          </div>
        </Field>

        {error ? (
          <p style={{ color: 'var(--bad)', margin: 0, fontWeight: 600 }}>{error}</p>
        ) : null}

        <button type="submit" className="btn btn-primary" disabled={busy || !userId}>
          {busy ? dict.loading : `${dict.loginAction} →`}
        </button>
      </form>
    </div>
  );
}
