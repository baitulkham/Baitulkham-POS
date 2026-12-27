import { useEffect, useState } from 'react';
import { ConfirmDialog, Field, Modal } from '../ui';
import { useStore } from '../../context/StoreContext';
import { preferredAccountId } from '../../lib/accounts';

export function CollectPaymentModal({
  open,
  onClose,
  onToast,
}: {
  open: boolean;
  onClose: () => void;
  onToast: (message: string, tone?: 'success' | 'warn' | 'error') => void;
}) {
  const { dict, state, payCustomer, formatRs } = useStore();
  const payableCustomers = state.customers.filter((c) => c.id !== 'c1');
  const defaultAccount = preferredAccountId(state.accounts);
  const [customerId, setCustomerId] = useState('');
  const [amount, setAmount] = useState(0);
  const [accountId, setAccountId] = useState(defaultAccount);
  const [busy, setBusy] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const due = payableCustomers.find((c) => c.balance > 0) ?? payableCustomers[0];
    setCustomerId(due?.id ?? '');
    setAmount(due && due.balance > 0 ? due.balance : 0);
    setAccountId(defaultAccount);
    setConfirmOpen(false);
  }, [open]);

  const customer = payableCustomers.find((c) => c.id === customerId);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (busy || !customerId || amount <= 0) return;
    setConfirmOpen(true);
  };

  const savePayment = async () => {
    if (busy || !customerId || amount <= 0) return;
    setBusy(true);
    try {
      await payCustomer(customerId, { amount, accountId });
      onToast(dict.successSaved);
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
      title={dict.collectPayment}
      subtitle={customer ? `${customer.name} · ${formatRs(customer.balance)}` : undefined}
      onClose={busy ? () => undefined : onClose}
      footer={
        <>
          <button type="button" className="btn btn-ghost" onClick={onClose} disabled={busy}>
            {dict.cancel}
          </button>
          <button type="submit" form="dash-collect-form" className="btn btn-primary" disabled={busy || !customerId}>
            {busy ? dict.loading : dict.collectPayment}
          </button>
        </>
      }
    >
      <form id="dash-collect-form" className="form-grid" onSubmit={(e) => void submit(e)}>
        <Field label={dict.customer}>
          <select
            value={customerId}
            onChange={(e) => {
              const next = payableCustomers.find((c) => c.id === e.target.value);
              setCustomerId(e.target.value);
              setAmount(next && next.balance > 0 ? next.balance : 0);
            }}
          >
            {payableCustomers.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} · {formatRs(c.balance)}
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
      </form>
    </Modal>
    <ConfirmDialog
      open={confirmOpen}
      title={dict.confirmCollectTitle}
      body={dict.confirmCollectBody}
      confirmLabel={dict.confirm}
      cancelLabel={dict.cancel}
      busyLabel={dict.loading}
      busy={busy}
      onCancel={() => {
        if (!busy) setConfirmOpen(false);
      }}
      onConfirm={() => void savePayment()}
    />
    </>
  );
}
