import { useState } from 'react';
import { Toast } from '../components/Toast';
import { useStore } from '../context/StoreContext';
import { isSameDay } from '../lib/db';

const CATEGORIES = [
  'Rent / کرایہ',
  'Utilities / بجلی گیس',
  'Packaging / پیکنگ',
  'Transport / کرایہ گاڑی',
  'Staff / تنخواہ',
  'Misc / دیگر',
];

export function Expenses() {
  const { dict, state, createExpense, formatRs, metrics } = useStore();
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [amount, setAmount] = useState(500);
  const [note, setNote] = useState('');
  const [toast, setToast] = useState<string | null>(null);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (amount <= 0) return;
    createExpense({ category, amount, note });
    setToast(dict.successExpense);
    setNote('');
  };

  const list = state.expenses.filter((e) => e.amount > 0);

  return (
    <div>
      <h2 className="page-title">{dict.expenses}</h2>
      <p className="page-sub">
        {dict.todayExpense}: <strong>{formatRs(metrics.todayExpense)}</strong>
      </p>

      <div className="grid-2" style={{ marginTop: '1rem' }}>
        <form className="panel form-grid" onSubmit={submit}>
          <h3>{dict.newExpense}</h3>
          <div className="field">
            <label>{dict.category}</label>
            <select value={category} onChange={(e) => setCategory(e.target.value)}>
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label>{dict.amount}</label>
            <input
              type="number"
              min={1}
              value={amount}
              onChange={(e) => setAmount(Number(e.target.value))}
            />
          </div>
          <div className="field">
            <label>{dict.note}</label>
            <input value={note} onChange={(e) => setNote(e.target.value)} />
          </div>
          <button type="submit" className="btn btn-primary">
            {dict.save}
          </button>
        </form>

        <section className="panel">
          <h3>Expense list</h3>
          {list.length === 0 ? (
            <p className="empty">{dict.empty}</p>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>When</th>
                  <th>{dict.category}</th>
                  <th>{dict.amount}</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {list.map((e) => (
                  <tr key={e.id}>
                    <td>{new Date(e.date).toLocaleString('en-PK')}</td>
                    <td>
                      {e.category}
                      {e.note ? (
                        <div>
                          <small style={{ color: 'var(--muted)' }}>{e.note}</small>
                        </div>
                      ) : null}
                    </td>
                    <td>{formatRs(e.amount)}</td>
                    <td>
                      {isSameDay(e.date) && <span className="chip">Today</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
      </div>

      <Toast message={toast} onClose={() => setToast(null)} />
    </div>
  );
}
