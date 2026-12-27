import { useEffect, useState } from 'react';
import { ConfirmDialog, Field, Modal } from '../ui';
import { useStore } from '../../context/StoreContext';
import { preferredAccountId } from '../../lib/accounts';

export function PayVendorModal({
  open,
  onClose,
  onToast,
}: {
  open: boolean;
  onClose: () => void;
  onToast: (message: string, tone?: 'success' | 'warn' | 'error') => void;
}) {
  const { dict, state, payVendor, formatRs } = useStore();
  const defaultAccount = preferredAccountId(state.accounts, true);
  const [vendorId, setVendorId] = useState('');
  const [amount, setAmount] = useState(0);
  const [accountId, setAccountId] = useState(defaultAccount);
  const [busy, setBusy] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const due = state.vendors.find((v) => v.balance > 0) ?? state.vendors[0];
    setVendorId(due?.id ?? '');
    setAmount(due && due.balance > 0 ? due.balance : 0);
    setAccountId(defaultAccount);
    setConfirmOpen(false);
  }, [open]);

  const vendor = state.vendors.find((v) => v.id === vendorId);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (busy || !vendorId || amount <= 0) return;
    setConfirmOpen(true);
  };

  const savePayment = async () => {
    if (busy || !vendorId || amount <= 0) return;
    setBusy(true);
    try {
      await payVendor(vendorId, { amount, accountId });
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
      title={dict.payVendor}
      subtitle={vendor ? `${vendor.name} · ${formatRs(vendor.balance)}` : undefined}
      onClose={busy ? () => undefined : onClose}
      footer={
        <>
          <button type="button" className="btn btn-ghost" onClick={onClose} disabled={busy}>
            {dict.cancel}
          </button>
          <button type="submit" form="dash-pay-vendor-form" className="btn btn-primary" disabled={busy || !vendorId}>
            {busy ? dict.loading : dict.payVendor}
          </button>
        </>
      }
    >
      <form id="dash-pay-vendor-form" className="form-grid" onSubmit={(e) => void submit(e)}>
        <Field label={dict.vendor}>
          <select
            value={vendorId}
            onChange={(e) => {
              const next = state.vendors.find((v) => v.id === e.target.value);
              setVendorId(e.target.value);
              setAmount(next && next.balance > 0 ? next.balance : 0);
            }}
          >
            {state.vendors.map((v) => (
              <option key={v.id} value={v.id}>
                {v.name} · {formatRs(v.balance)}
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
      title={dict.confirmPayVendorTitle}
      body={dict.confirmPayVendorBody}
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
