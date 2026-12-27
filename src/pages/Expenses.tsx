import { useEffect, useState } from 'react';
import { Toast } from '../components/Toast';
import { ConfirmDialog, EmptyState, Field, Modal, Money, PageHeader } from '../components/ui';
import { useStore } from '../context/StoreContext';
import { useQueryFlag } from '../hooks/useQueryFlag';
import { preferredAccountId } from '../lib/accounts';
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
  const [accountId, setAccountId] = useState(() => preferredAccountId(state.accounts, true));
  const [toast, setToast] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  useQueryFlag('new', () => setFormOpen(true));

  useEffect(() => {
    if (!formOpen) return;
    setAccountId(preferredAccountId(state.accounts, true));
  }, [formOpen, state.accounts]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (busy || amount <= 0) return;
    setConfirmOpen(true);
  };

  const saveExpense = async () => {
    if (busy || amount <= 0) return;
    setBusy(true);
    try {
      await createExpense({ category, amount, note, accountId });
      setToast(dict.successExpense);
      setNote('');
      setFormOpen(false);
      setConfirmOpen(false);
    } catch (err) {
      setToast(err instanceof Error ? err.message : dict.apiError);
    } finally {
      setBusy(false);
    }
  };

  const list = state.expenses.filter((e) => e.amount > 0);

  return (
    <div>
      <PageHeader
        title={dict.expenses}
        subtitle={dict.expenseList}
        actions={
          <button type="button" className="btn btn-primary" onClick={() => setFormOpen(true)}>
            {dict.newExpense}
          </button>
        }
      />
      <div className="dash-kpis-5" style={{ marginBottom: '1rem' }}>
        <div className="kpi-card gold">
          <div className="label">{dict.todayExpense}</div>
          <div className="value">
            <Money value={formatRs(metrics.todayExpense)} />
          </div>
        </div>
      </div>

      <section className="panel">
        <h3>{dict.expenseList}</h3>
        {list.length === 0 ? (
          <EmptyState message={dict.empty} />
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>{dict.date}</th>
                  <th>{dict.category}</th>
                  <th>{dict.accounts}</th>
                  <th>{dict.amount}</th>
                  <th>{dict.openingBalance}</th>
                  <th>{dict.closingBalance}</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {list.map((e) => {
                  const account = state.accounts.find((a) => a.id === e.accountId);
                  return (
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
                      <td>{account?.name ?? '—'}</td>
                      <td>
                        <Money value={formatRs(e.amount)} />
                      </td>
                      <td>
                        {e.accountOpeningBalance == null ? '—' : <Money value={formatRs(e.accountOpeningBalance)} />}
                      </td>
                      <td>
                        {e.accountClosingBalance == null ? '—' : <Money value={formatRs(e.accountClosingBalance)} />}
                      </td>
                      <td>{isSameDay(e.date) && <span className="chip">{dict.todayChip}</span>}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <Modal
        open={formOpen}
        title={dict.newExpense}
        onClose={() => {
          if (!busy) setFormOpen(false);
        }}
        footer={
          <>
            <button type="button" className="btn btn-ghost" onClick={() => setFormOpen(false)} disabled={busy}>
              {dict.cancel}
            </button>
            <button type="submit" form="expense-form" className="btn btn-primary" disabled={busy}>
              {busy ? dict.loading : dict.save}
            </button>
          </>
        }
      >
        <form id="expense-form" className="form-grid" onSubmit={submit}>
          <Field label={dict.category}>
            <select value={category} onChange={(e) => setCategory(e.target.value)}>
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </Field>
          <Field label={dict.amount}>
            <input type="number" min={1} value={amount} onChange={(e) => setAmount(Number(e.target.value))} />
          </Field>
          <Field label={dict.accounts}>
            <select value={accountId} onChange={(e) => setAccountId(e.target.value)}>
              {state.accounts.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name} · {formatRs(a.balance)}
                </option>
              ))}
            </select>
          </Field>
          <Field label={dict.note}>
            <input value={note} onChange={(e) => setNote(e.target.value)} />
          </Field>
        </form>
      </Modal>

      <ConfirmDialog
        open={confirmOpen}
        title={dict.confirmExpenseTitle}
        body={dict.confirmExpenseBody}
        confirmLabel={dict.confirm}
        cancelLabel={dict.cancel}
        busyLabel={dict.loading}
        busy={busy}
        onCancel={() => {
          if (!busy) setConfirmOpen(false);
        }}
        onConfirm={() => void saveExpense()}
      />
      <Toast message={toast} onClose={() => setToast(null)} />
    </div>
  );
}
