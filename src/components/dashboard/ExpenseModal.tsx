import { useEffect, useState } from 'react';
import { ConfirmDialog, Field, Modal } from '../ui';
import { useStore } from '../../context/StoreContext';
import { preferredAccountId } from '../../lib/accounts';

const CATEGORIES = [
  'Rent / کرایہ',
  'Utilities / بجلی گیس',
  'Packaging / پیکنگ',
  'Transport / کرایہ گاڑی',
  'Staff / تنخواہ',
  'Misc / دیگر',
];

export function ExpenseModal({
  open,
  onClose,
  onToast,
}: {
  open: boolean;
  onClose: () => void;
  onToast: (message: string, tone?: 'success' | 'warn' | 'error') => void;
}) {
  const { dict, state, createExpense, formatRs } = useStore();
  const defaultAccount = preferredAccountId(state.accounts, true);
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [amount, setAmount] = useState(500);
  const [note, setNote] = useState('');
  const [accountId, setAccountId] = useState(defaultAccount);
  const [busy, setBusy] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    setCategory(CATEGORIES[0]);
    setAmount(500);
    setNote('');
    setAccountId(defaultAccount);
    setConfirmOpen(false);
  }, [open]);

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
      onToast(dict.successExpense);
      setConfirmOpen(false);
      onClose();
    } catch (err) {
      onToast(err instanceof Error ? err.message : dict.apiError, 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
    <Modal
      open={open}
      title={dict.newExpense}
      onClose={busy ? () => undefined : onClose}
      footer={
        <>
          <button type="button" className="btn btn-ghost" onClick={onClose} disabled={busy}>
            {dict.cancel}
          </button>
          <button type="submit" form="dash-expense-form" className="btn btn-primary" disabled={busy}>
            {busy ? dict.loading : dict.save}
          </button>
        </>
      }
    >
      <form id="dash-expense-form" className="form-grid" onSubmit={(e) => void submit(e)}>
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
    </>
  );
}
