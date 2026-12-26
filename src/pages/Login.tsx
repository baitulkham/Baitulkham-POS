import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { BrandLogo } from '../components/BrandLogo';
import { useStore } from '../context/StoreContext';
import { roleLabel } from '../lib/roles';

export function Login() {
  const { state, dict, lang, login, currentUser } = useStore();
  const navigate = useNavigate();
  const [userId, setUserId] = useState(state.users.find((u) => u.active)?.id ?? '');
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');

  if (currentUser) return <Navigate to="/" replace />;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = login(userId, pin);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    navigate('/');
  };

  return (
    <div className="login-screen">
      <form className="login-card panel form-grid" onSubmit={submit}>
        <BrandLogo />
        <div>
          <p className="page-sub">{dict.loginTitle}</p>
          <p className="tip" style={{ marginTop: '0.85rem' }}>
            {dict.loginSub}
          </p>
        </div>

        <div className="field">
          <label>{dict.signedInAs}</label>
          <select value={userId} onChange={(e) => setUserId(e.target.value)}>
            {state.users
              .filter((u) => u.active)
              .map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name} — {roleLabel(u.role, lang === 'easy')}
                </option>
              ))}
          </select>
        </div>

        <div className="field">
          <label>{dict.pin}</label>
          <input
            type="password"
            inputMode="numeric"
            value={pin}
            onChange={(e) => setPin(e.target.value)}
            placeholder="••••"
            autoFocus
          />
        </div>

        {error ? (
          <p style={{ color: 'var(--bad)', margin: 0, fontWeight: 600 }}>{error}</p>
        ) : null}

        <button type="submit" className="btn btn-primary">
          Login
        </button>
      </form>
    </div>
  );
}
