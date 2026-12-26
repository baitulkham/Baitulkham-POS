import { useState } from 'react';
import { Toast } from '../components/Toast';
import { useStore } from '../context/StoreContext';
import { roleLabel } from '../lib/roles';
import type { Role, ShopUser } from '../lib/types';

const empty = (): Omit<ShopUser, 'id'> => ({
  name: '',
  phone: '',
  pin: '0000',
  role: 'salesman',
  active: true,
});

export function Users() {
  const { dict, lang, state, upsertUser, deleteUser } = useStore();
  const [form, setForm] = useState(empty());
  const [editId, setEditId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const startEdit = (u: ShopUser) => {
    setEditId(u.id);
    setForm({
      name: u.name,
      phone: u.phone,
      pin: u.pin,
      role: u.role,
      active: u.active,
    });
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.pin.trim()) return;
    const res = upsertUser(form, editId ?? undefined);
    if (!res.ok) {
      setToast(res.error);
      return;
    }
    setToast(dict.successSaved);
    setForm(empty());
    setEditId(null);
  };

  return (
    <div>
      <h2 className="page-title">{dict.users}</h2>
      <p className="tip">{dict.tipUsers}</p>

      <div className="grid-2">
        <form className="panel form-grid" onSubmit={submit}>
          <h3>{editId ? dict.edit : dict.add}</h3>
          <div className="field">
            <label>{dict.name}</label>
            <input
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              required
            />
          </div>
          <div className="field">
            <label>{dict.phone}</label>
            <input
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
            />
          </div>
          <div className="field">
            <label>{dict.pin}</label>
            <input
              value={form.pin}
              onChange={(e) => setForm({ ...form, pin: e.target.value })}
              required
            />
          </div>
          <div className="field">
            <label>{dict.role}</label>
            <select
              value={form.role}
              onChange={(e) => setForm({ ...form, role: e.target.value as Role })}
            >
              <option value="salesman">{roleLabel('salesman', lang === 'easy')}</option>
              <option value="manager">{roleLabel('manager', lang === 'easy')}</option>
              <option value="owner">{roleLabel('owner', lang === 'easy')}</option>
            </select>
          </div>
          <label style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
            <input
              type="checkbox"
              checked={form.active}
              onChange={(e) => setForm({ ...form, active: e.target.checked })}
            />
            {dict.active}
          </label>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button type="submit" className="btn btn-primary">
              {dict.save}
            </button>
            {editId ? (
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => {
                  setEditId(null);
                  setForm(empty());
                }}
              >
                {dict.cancel}
              </button>
            ) : null}
          </div>
        </form>

        <section className="panel">
          <h3>{dict.users}</h3>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>{dict.name}</th>
                  <th>{dict.role}</th>
                  <th>{dict.pin}</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {state.users.map((u) => (
                  <tr key={u.id}>
                    <td>
                      <div style={{ fontWeight: 600 }}>{u.name}</div>
                      <small style={{ color: 'var(--muted)' }}>{u.phone}</small>
                    </td>
                    <td>
                      <span className="chip">{roleLabel(u.role, lang === 'easy')}</span>
                      {!u.active ? <span className="chip warn">{dict.inactive}</span> : null}
                    </td>
                    <td>{u.pin}</td>
                    <td style={{ display: 'flex', gap: '0.35rem' }}>
                      <button type="button" className="btn btn-ghost" onClick={() => startEdit(u)}>
                        {dict.edit}
                      </button>
                      <button
                        type="button"
                        className="btn btn-danger-soft"
                        onClick={() => {
                          const res = deleteUser(u.id);
                          setToast(res.ok ? dict.successDeleted : res.error);
                        }}
                      >
                        {dict.delete}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      <Toast message={toast} onClose={() => setToast(null)} />
    </div>
  );
}
