import { useState } from 'react';
import { Toast } from '../components/Toast';
import { useStore } from '../context/StoreContext';
import type { Vendor } from '../lib/types';

const empty = () => ({ name: '', phone: '', city: '', balance: 0 });

export function Vendors() {
  const { dict, state, formatRs, upsertVendor, deleteVendor } = useStore();
  const [form, setForm] = useState(empty());
  const [editId, setEditId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const startEdit = (v: Vendor) => {
    setEditId(v.id);
    setForm({ name: v.name, phone: v.phone, city: v.city, balance: v.balance });
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    upsertVendor(form, editId ?? undefined);
    setToast(dict.successSaved);
    setForm(empty());
    setEditId(null);
  };

  return (
    <div>
      <h2 className="page-title">{dict.vendors}</h2>
      <p className="page-sub">
        Balance &gt; 0 = {dict.vendorPayable}
      </p>

      <div className="grid-2" style={{ marginTop: '1rem' }}>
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
            <label>{dict.city}</label>
            <input
              value={form.city}
              onChange={(e) => setForm({ ...form, city: e.target.value })}
            />
          </div>
          <div className="field">
            <label>{dict.openingBalance}</label>
            <input
              type="number"
              value={form.balance}
              onChange={(e) => setForm({ ...form, balance: Number(e.target.value) })}
            />
          </div>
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
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>{dict.name}</th>
                  <th>{dict.city}</th>
                  <th>Balance</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {state.vendors.map((v) => (
                  <tr key={v.id}>
                    <td>
                      <div style={{ fontWeight: 600 }}>{v.name}</div>
                      <small style={{ color: 'var(--muted)' }}>{v.phone}</small>
                    </td>
                    <td>{v.city}</td>
                    <td>
                      <span className={`chip ${v.balance > 0 ? 'warn' : 'good'}`}>
                        {formatRs(v.balance)}
                      </span>
                    </td>
                    <td style={{ display: 'flex', gap: '0.35rem' }}>
                      <button type="button" className="btn btn-ghost" onClick={() => startEdit(v)}>
                        {dict.edit}
                      </button>
                      <button
                        type="button"
                        className="btn btn-danger-soft"
                        onClick={() => {
                          const res = deleteVendor(v.id);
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
