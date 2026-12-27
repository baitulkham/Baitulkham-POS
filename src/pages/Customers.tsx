import { useEffect, useState } from 'react';
import { Toast } from '../components/Toast';
import { ConfirmDialog, EmptyState, Field, Modal, Money, PageHeader, TableSkeleton } from '../components/ui';
import { useStore } from '../context/StoreContext';
import { useQueryFlag } from '../hooks/useQueryFlag';
import { preferredAccountId } from '../lib/accounts';
import { fetchCustomerSales, fetchCustomerTxns } from '../lib/api';
import { isPastDue } from '../lib/sale-catalog';
import { buildCustomerLedgerFromTxns } from '../lib/ledger';
import type { Customer, Sale, ShopTxn } from '../lib/types';

const empty = () => ({ name: '', phone: '', balance: 0, creditLimit: 0, dueDate: '' });

export function Customers() {
  const { dict, state, formatRs, upsertCustomer, deleteCustomer, payCustomer } = useStore();
  const [form, setForm] = useState(empty());
  const [editId, setEditId] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [selected, setSelected] = useState<Customer | null>(null);
  const [txns, setTxns] = useState<ShopTxn[]>([]);
  const [sales, setSales] = useState<Sale[]>([]);
  const [payOpen, setPayOpen] = useState(false);
  const [payAmount, setPayAmount] = useState(0);
  const [accountId, setAccountId] = useState(() => preferredAccountId(state.accounts));
  const [toast, setToast] = useState<string | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [confirmSave, setConfirmSave] = useState(false);
  const [confirmPay, setConfirmPay] = useState(false);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [busy, setBusy] = useState(false);
  const [txnLoading, setTxnLoading] = useState(false);
  const [query, setQuery] = useState('');

  useQueryFlag('new', () => {
    setEditId(null);
    setForm(empty());
    setFormOpen(true);
  });
  useQueryFlag('pay', () => {
    const due = state.customers.find((c) => c.id !== 'c1' && c.balance > 0) ?? state.customers.find((c) => c.id !== 'c1');
    if (due) {
      setSelected(due);
      setPayOpen(true);
    }
  });

  useEffect(() => {
    if (!payOpen) return;
    setAccountId(preferredAccountId(state.accounts));
  }, [payOpen, state.accounts]);

  const startEdit = (c: Customer) => {
    setEditId(c.id);
    setForm({
      name: c.name,
      phone: c.phone,
      balance: c.openingBalance ?? c.balance,
      creditLimit: c.creditLimit ?? 0,
      dueDate: c.dueDate ?? '',
    });
    setFormOpen(true);
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (busy || !form.name.trim()) return;
    setConfirmSave(true);
  };

  const saveCustomer = async () => {
    if (busy) return;
    setBusy(true);
    try {
      await upsertCustomer(form, editId ?? undefined);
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
      setSales([]);
      return;
    }
    setTxnLoading(true);
    void fetchCustomerTxns(selected.id)
      .then(setTxns)
      .catch(() => setTxns([]))
      .finally(() => setTxnLoading(false));
    void fetchCustomerSales(selected.id)
      .then(setSales)
      .catch(() => setSales([]));
  }, [selected, state.customers]);

  const live = selected ? state.customers.find((c) => c.id === selected.id) ?? selected : null;
  const filtered = state.customers.filter((c) => {
    const q = query.trim().toLowerCase();
    return !q || `${c.name} ${c.phone}`.toLowerCase().includes(q);
  });

  return (
    <div>
      <PageHeader
        title={dict.customers}
        subtitle={dict.customersSub}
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
            {dict.addCustomer}
          </button>
        }
      />

      <Field label={dict.search}>
        <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={dict.searchPlaceholder} />
      </Field>

      <div className="split-page">
        <section className="panel">
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>{dict.name}</th>
                  <th>{dict.phone}</th>
                  <th>{dict.customerReceivable}</th>
                  <th>{dict.creditLimit}</th>
                  <th>{dict.dueDate}</th>
                  <th>{dict.status}</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((c) => (
                  <tr key={c.id}>
                    <td>
                      <button type="button" className="btn btn-ghost" onClick={() => setSelected(c)}>
                        {c.name}
                      </button>
                    </td>
                    <td>{c.phone || '—'}</td>
                    <td>
                      <Money value={formatRs(c.balance)} />
                    </td>
                    <td>{c.id === 'c1' ? '—' : c.creditLimit ? <Money value={formatRs(c.creditLimit)} /> : dict.noLimit}</td>
                    <td>{c.dueDate || '—'}</td>
                    <td>
                      <span className={`chip ${c.id === 'c1' ? '' : isPastDue(c) || c.balance > 0 ? 'warn' : 'good'}`}>
                        {c.id === 'c1' ? dict.notAllowed : isPastDue(c) ? dict.pastDue : c.balance > 0 ? dict.receivable : dict.settled}
                      </span>
                    </td>
                    <td style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
                      {c.id !== 'c1' ? (
                        <button
                          type="button"
                          className="btn btn-primary"
                          onClick={() => {
                            setSelected(c);
                            setPayOpen(true);
                          }}
                        >
                          {dict.collectPayment}
                        </button>
                      ) : null}
                      <button type="button" className="btn btn-ghost" onClick={() => startEdit(c)}>
                        {dict.edit}
                      </button>
                      {c.id !== 'c1' ? (
                        <button type="button" className="btn btn-danger-soft" onClick={() => setDeleteId(c.id)}>
                          {dict.delete}
                        </button>
                      ) : null}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <aside className="panel side-card">
          {live ? (
            <>
              <div className="panel-head">
                <div>
                  <p className="page-sub">{dict.customerLedger}</p>
                  <h3>{live.name}</h3>
                  <p className="page-sub">{live.phone}</p>
                </div>
              </div>
              <div className="note-banner" style={{ justifyContent: 'space-between' }}>
                <div>
                  <div className="page-sub">{dict.customerReceivable}</div>
                  <strong>
                    <Money value={formatRs(live.balance)} />
                  </strong>
                </div>
                {live.id !== 'c1' ? (
                  <button type="button" className="btn btn-primary" onClick={() => setPayOpen(true)}>
                    {dict.collectPayment}
                  </button>
                ) : null}
              </div>
              <p className="page-sub">
                {dict.creditLimit}:{' '}
                {live.creditLimit ? formatRs(live.creditLimit) : dict.noLimit}
                {live.dueDate ? ` · ${dict.dueDate} ${live.dueDate}` : ''}
              </p>
              {isPastDue(live) ? <p className="note-banner">{dict.pastDue}</p> : null}
              {txnLoading ? (
                <TableSkeleton rows={4} />
              ) : txns.length === 0 ? (
                <EmptyState message={dict.customerLedgerEmpty} />
              ) : (
                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>{dict.date}</th>
                        <th>{dict.note}</th>
                        <th>{dict.debit}</th>
                        <th>{dict.creditAmt}</th>
                        <th>{dict.currentBalance}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {buildCustomerLedgerFromTxns([...txns].reverse(), dict).map((row) => (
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
              <h3 style={{ marginTop: '1rem' }}>{dict.customerSales}</h3>
              {sales.length === 0 ? (
                <EmptyState message={dict.empty} />
              ) : (
                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>{dict.date}</th>
                        <th>{dict.invoiceNo}</th>
                        <th>{dict.total}</th>
                        <th>{dict.customerReturns}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {sales.map((sale) => (
                        <tr key={sale.id}>
                          <td>{new Date(sale.date).toLocaleString('en-PK')}</td>
                          <td>{sale.invoiceNo || '—'}</td>
                          <td>
                            <Money value={formatRs(sale.total)} />
                          </td>
                          <td>
                            {sale.returnedTotal ? <Money value={formatRs(sale.returnedTotal)} /> : '—'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          ) : (
            <EmptyState message={dict.selectCustomer} />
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
            <button type="submit" form="customer-form" className="btn btn-primary" disabled={busy}>
              {busy ? dict.loading : dict.save}
            </button>
          </>
        }
      >
        <form id="customer-form" className="form-grid" onSubmit={submit}>
          <Field label={dict.name}>
            <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
          </Field>
          <Field label={dict.phone}>
            <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
          </Field>
          <Field label={dict.openingBalance} hint={editId ? dict.balanceLocked : undefined}>
            <input
              type="number"
              value={form.balance}
              disabled={Boolean(editId)}
              onChange={(e) => setForm({ ...form, balance: Number(e.target.value) })}
            />
          </Field>
          <Field label={dict.creditLimit} hint={dict.creditLimitHint}>
            <input
              type="number"
              min={0}
              value={form.creditLimit}
              onChange={(e) => setForm({ ...form, creditLimit: Number(e.target.value) })}
            />
          </Field>
          <Field label={dict.dueDate}>
            <input
              type="date"
              value={form.dueDate}
              onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
            />
          </Field>
        </form>
      </Modal>

      <Modal
        open={payOpen && Boolean(live) && live?.id !== 'c1'}
        title={dict.collectPayment}
        subtitle={live ? `${live.name} · ${formatRs(live.balance)}` : undefined}
        onClose={() => {
          if (!busy) setPayOpen(false);
        }}
        footer={
          <>
            <button type="button" className="btn btn-ghost" onClick={() => setPayOpen(false)} disabled={busy}>
              {dict.cancel}
            </button>
            <button type="submit" form="collect-form" className="btn btn-primary" disabled={busy}>
              {busy ? dict.loading : dict.collectPayment}
            </button>
          </>
        }
      >
        <form
          id="collect-form"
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
        onConfirm={() => void saveCustomer()}
      />
      <ConfirmDialog
        open={confirmPay}
        title={dict.confirmCollectTitle}
        body={dict.confirmCollectBody}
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
          void payCustomer(live.id, { amount: payAmount, accountId })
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
          void deleteCustomer(deleteId)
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
