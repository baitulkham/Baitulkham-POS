import { useEffect, useState } from 'react';
import { Toast } from '../components/Toast';
import { ConfirmDialog, EmptyState, Field, Modal, Money, PageHeader, TableSkeleton } from '../components/ui';
import { useStore } from '../context/StoreContext';
import { useQueryFlag } from '../hooks/useQueryFlag';
import { preferredAccountId } from '../lib/accounts';
import { fetchVendorTxns } from '../lib/api';
import { buildVendorLedgerFromTxns } from '../lib/ledger';
import type { ShopTxn, Vendor } from '../lib/types';

const empty = () => ({ name: '', phone: '', city: '', openingBalance: 0 });

export function Vendors() {
  const { dict, state, formatRs, upsertVendor, deleteVendor, payVendor } = useStore();
  const [form, setForm] = useState(empty());
  const [editId, setEditId] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [selected, setSelected] = useState<Vendor | null>(null);
  const [txns, setTxns] = useState<ShopTxn[]>([]);
  const [payOpen, setPayOpen] = useState(false);
  const [payAmount, setPayAmount] = useState(0);
  const [accountId, setAccountId] = useState(() => preferredAccountId(state.accounts, true));
  const [toast, setToast] = useState<string | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [confirmSave, setConfirmSave] = useState(false);
  const [confirmPay, setConfirmPay] = useState(false);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [busy, setBusy] = useState(false);
  const [txnLoading, setTxnLoading] = useState(false);

  useQueryFlag('new', () => {
    setEditId(null);
    setForm(empty());
    setFormOpen(true);
  });
  useQueryFlag('pay', () => {
    const due = state.vendors.find((v) => v.balance > 0) ?? state.vendors[0];
    if (due) {
      setSelected(due);
      setPayOpen(true);
    }
  });

  useEffect(() => {
    if (!payOpen) return;
    setAccountId(preferredAccountId(state.accounts, true));
  }, [payOpen, state.accounts]);

  const startEdit = (v: Vendor) => {
    setEditId(v.id);
    setForm({ name: v.name, phone: v.phone, city: v.city, openingBalance: v.openingBalance });
    setFormOpen(true);
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (busy || !form.name.trim()) return;
    setConfirmSave(true);
  };

  const saveVendor = async () => {
    if (busy) return;
    setBusy(true);
    try {
      await upsertVendor(form, editId ?? undefined);
      setToast(dict.successSaved);
      setForm(empty());
      setEditId(null);
      setFormOpen(false);
      setConfirmSave(false);
    } catch (err) {
      setToast(err instanceof Error ? err.message : dict.apiError);
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => {
    if (!selected) {
      setTxns([]);
      return;
    }
    setTxnLoading(true);
    void fetchVendorTxns(selected.id)
      .then(setTxns)
      .catch(() => setTxns([]))
      .finally(() => setTxnLoading(false));
  }, [selected, state.vendors]);

  const live = selected ? state.vendors.find((v) => v.id === selected.id) ?? selected : null;

  return (
    <div>
      <PageHeader
        title={dict.vendors}
        subtitle={dict.vendorsSub}
        actions={
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              setEditId(null);
              setForm(empty());
              setFormOpen(true);
            }}
          >
            {dict.addVendor}
          </button>
        }
      />

      <div className="split-page">
        <section className="panel">
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>{dict.name}</th>
                  <th>{dict.city}</th>
                  <th>{dict.phone}</th>
                  <th>{dict.vendorPayable}</th>
                  <th>{dict.status}</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {state.vendors.map((v) => (
                  <tr key={v.id}>
                    <td>
                      <button type="button" className="btn btn-ghost" onClick={() => setSelected(v)}>
                        {v.name}
                      </button>
                    </td>
                    <td>{v.city}</td>
                    <td>{v.phone}</td>
                    <td>
                      <Money value={formatRs(v.balance)} />
                    </td>
                    <td>
                      <span className={`chip ${v.balance > 0 ? 'warn' : 'good'}`}>
                        {v.balance > 0 ? dict.payable : dict.settled}
                      </span>
                    </td>
                    <td style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        className="btn btn-primary"
                        onClick={() => {
                          setSelected(v);
                          setPayOpen(true);
                        }}
                      >
                        {dict.payVendor}
                      </button>
                      <button type="button" className="btn btn-ghost" onClick={() => startEdit(v)}>
                        {dict.edit}
                      </button>
                      <button type="button" className="btn btn-danger-soft" onClick={() => setDeleteId(v.id)}>
                        {dict.delete}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="page-sub">
            {dict.vendorsSub} · {state.vendors.length}
          </p>
        </section>

        <aside className="panel side-card">
          {live ? (
            <>
              <h3>{live.name}</h3>
              <p className="page-sub">{live.phone}</p>
              <div className="note-banner" style={{ justifyContent: 'space-between' }}>
                <div>
                  <div className="page-sub">{dict.vendorPayable}</div>
                  <strong>
                    <Money value={formatRs(live.balance)} />
                  </strong>
                </div>
                <button type="button" className="btn btn-primary" onClick={() => setPayOpen(true)}>
                  {dict.payVendor}
                </button>
              </div>
              {txnLoading ? (
                <TableSkeleton rows={4} />
              ) : txns.length === 0 ? (
                <EmptyState message={dict.empty} />
              ) : (
                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>{dict.date}</th>
                        <th>{dict.note}</th>
                        <th>{dict.debitVendor}</th>
                        <th>{dict.creditVendor}</th>
                        <th>{dict.currentBalance}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {buildVendorLedgerFromTxns([...txns].reverse(), dict).map((row) => (
                        <tr key={row.id}>
                          <td>{new Date(row.date).toLocaleString('en-PK')}</td>
                          <td>{row.description}</td>
                          <td>{row.debit ? <Money value={formatRs(row.debit)} /> : '—'}</td>
                          <td>{row.credit ? <Money value={formatRs(row.credit)} /> : '—'}</td>
                          <td><Money value={formatRs(row.balance)} /></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          ) : (
            <EmptyState message={dict.vendor} />
          )}
        </aside>
      </div>

      <Modal
        open={formOpen}
        title={editId ? dict.edit : dict.add}
        onClose={() => {
          if (!busy) setFormOpen(false);
        }}
        footer={
          <>
            <button type="button" className="btn btn-ghost" onClick={() => setFormOpen(false)} disabled={busy}>
              {dict.cancel}
            </button>
            <button type="submit" form="vendor-form" className="btn btn-primary" disabled={busy}>
              {busy ? dict.loading : dict.save}
            </button>
          </>
        }
      >
        <form id="vendor-form" className="form-grid" onSubmit={submit}>
          <Field label={dict.name}>
            <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
          </Field>
          <Field label={dict.phone}>
            <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
          </Field>
          <Field label={dict.city}>
            <input value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} />
          </Field>
          <Field label={dict.openingBalance} hint={editId ? dict.balanceLocked : undefined}>
            <input
              type="number"
              value={form.openingBalance}
              disabled={Boolean(editId)}
              onChange={(e) => setForm({ ...form, openingBalance: Number(e.target.value) })}
            />
          </Field>
        </form>
      </Modal>

      <Modal
        open={payOpen && Boolean(live)}
        title={dict.payVendor}
        subtitle={live ? `${live.name} · ${formatRs(live.balance)}` : undefined}
        onClose={() => {
          if (!busy) setPayOpen(false);
        }}
        footer={
          <>
            <button type="button" className="btn btn-ghost" onClick={() => setPayOpen(false)} disabled={busy}>
              {dict.cancel}
            </button>
            <button type="submit" form="pay-vendor-form" className="btn btn-primary" disabled={busy}>
              {busy ? dict.loading : dict.payVendor}
            </button>
          </>
        }
      >
        <form
          id="pay-vendor-form"
          className="form-grid"
          onSubmit={(e) => {
            e.preventDefault();
            if (busy || !live) return;
            setConfirmPay(true);
          }}
        >
          <Field label={dict.amount}>
            <input type="number" min={1} value={payAmount} onChange={(e) => setPayAmount(Number(e.target.value))} />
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
        open={confirmSave}
        title={dict.confirmSaveTitle}
        body={dict.confirmSaveBody}
        confirmLabel={dict.confirm}
        cancelLabel={dict.cancel}
        busyLabel={dict.loading}
        busy={busy}
        onCancel={() => {
          if (!busy) setConfirmSave(false);
        }}
        onConfirm={() => void saveVendor()}
      />
      <ConfirmDialog
        open={confirmPay}
        title={dict.confirmPayVendorTitle}
        body={dict.confirmPayVendorBody}
        confirmLabel={dict.confirm}
        cancelLabel={dict.cancel}
        busyLabel={dict.loading}
        busy={busy}
        onCancel={() => {
          if (!busy) setConfirmPay(false);
        }}
        onConfirm={() => {
          if (!live || busy) return;
          setBusy(true);
          void payVendor(live.id, { amount: payAmount, accountId })
            .then(() => {
              setToast(dict.successSaved);
              setPayAmount(0);
              setPayOpen(false);
              setConfirmPay(false);
            })
            .catch((err: unknown) => setToast(err instanceof Error ? err.message : dict.apiError))
            .finally(() => setBusy(false));
        }}
      />
      <ConfirmDialog
        open={Boolean(deleteId)}
        title={dict.confirmDeleteTitle}
        body={dict.confirmDeleteBody}
        confirmLabel={dict.delete}
        cancelLabel={dict.cancel}
        busyLabel={dict.loading}
        danger
        busy={deleteBusy}
        onCancel={() => {
          if (!deleteBusy) setDeleteId(null);
        }}
        onConfirm={() => {
          if (!deleteId || deleteBusy) return;
          setDeleteBusy(true);
          void deleteVendor(deleteId)
            .then((res) => {
              setToast(res.ok ? dict.successDeleted : res.error);
              setDeleteId(null);
            })
            .finally(() => setDeleteBusy(false));
        }}
      />
      <Toast message={toast} onClose={() => setToast(null)} />
    </div>
  );
}
