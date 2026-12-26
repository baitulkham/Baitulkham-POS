import { useState } from 'react';
import { Toast } from '../components/Toast';
import { useStore } from '../context/StoreContext';
import type { Customer } from '../lib/types';

const empty = () => ({ name: '', phone: '', balance: 0 });

export function Customers() {
  const { dict, state, formatRs, upsertCustomer, deleteCustomer } = useStore();
  const [form, setForm] = useState(empty());
  const [editId, setEditId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const startEdit = (c: Customer) => {
    setEditId(c.id);
    setForm({ name: c.name, phone: c.phone, balance: c.balance });
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    upsertCustomer(form, editId ?? undefined);
    setToast(dict.successSaved);
    setForm(empty());
    setEditId(null);
  };

  return (
    <div>
      <h2 className="page-title">{dict.customers}</h2>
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
                  <th>{dict.phone}</th>
                  <th>{dict.customerReceivable}</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {state.customers.map((c) => (
                  <tr key={c.id}>
                    <td style={{ fontWeight: 600 }}>{c.name}</td>
                    <td>{c.phone}</td>
                    <td>{formatRs(c.balance)}</td>
                    <td style={{ display: 'flex', gap: '0.35rem' }}>
                      <button type="button" className="btn btn-ghost" onClick={() => startEdit(c)}>
                        {dict.edit}
                      </button>
                      <button
                        type="button"
                        className="btn btn-danger-soft"
                        onClick={() => {
                          const res = deleteCustomer(c.id);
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
