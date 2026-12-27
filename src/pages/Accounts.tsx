import { useEffect, useState } from 'react';
import { Toast } from '../components/Toast';
import { ConfirmDialog, EmptyState, Field, Modal, Money, PageHeader, TableSkeleton } from '../components/ui';
import { useStore } from '../context/StoreContext';
import { fetchAccountTxns } from '../lib/api';
import { txnLabel, txnNoteLabel } from '../lib/labels';
import type { Account, ShopTxn } from '../lib/types';

function cashMove(txn: ShopTxn) {
  const open = txn.accountOpeningBalance ?? 0;
  const close = txn.accountClosingBalance ?? open;
  return {
    cashIn: Math.max(0, close - open),
    cashOut: Math.max(0, open - close),
    closing: txn.accountClosingBalance,
  };
}

const empty = () => ({
  name: '',
  nameUr: '',
  type: 'CASH' as Account['type'],
  openingBalance: 0,
});

export function Accounts() {
  const { dict, state, formatRs, upsertAccount, depositAccount, transferAccount, drawAccount, deleteAccount, can } =
    useStore();
  const [form, setForm] = useState(empty());
  const [editId, setEditId] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [selected, setSelected] = useState<Account | null>(null);
  const [txns, setTxns] = useState<ShopTxn[]>([]);
  const [toast, setToast] = useState<string | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [confirmSave, setConfirmSave] = useState(false);
  const [confirmDeposit, setConfirmDeposit] = useState(false);
  const [depositOpen, setDepositOpen] = useState(false);
  const [depositAmount, setDepositAmount] = useState(0);
  const [depositNote, setDepositNote] = useState('');
  const [transferOpen, setTransferOpen] = useState(false);
  const [drawOpen, setDrawOpen] = useState(false);
  const [confirmTransfer, setConfirmTransfer] = useState(false);
  const [confirmDraw, setConfirmDraw] = useState(false);
  const [fromAccountId, setFromAccountId] = useState('');
  const [toAccountId, setToAccountId] = useState('');
  const [moveAmount, setMoveAmount] = useState(0);
  const [moveNote, setMoveNote] = useState('');
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [busy, setBusy] = useState(false);
  const [txnLoading, setTxnLoading] = useState(false);
  const canWrite = can('accounts.write') || can('accounts');

  useEffect(() => {
    if (!selected && state.accounts[0]) {
      setSelected(state.accounts.find((a) => a.isDefault) ?? state.accounts[0]);
    }
  }, [selected, state.accounts]);

  useEffect(() => {
    if (!selected) {
      setTxns([]);
      return;
    }
    setTxnLoading(true);
    void fetchAccountTxns(selected.id)
      .then(setTxns)
      .catch(() => setTxns([]))
      .finally(() => setTxnLoading(false));
  }, [selected, state.accounts]);

  const live = selected ? state.accounts.find((a) => a.id === selected.id) ?? selected : null;

  const startEdit = (a: Account) => {
    setEditId(a.id);
    setForm({
      name: a.name,
      nameUr: a.nameUr,
      type: a.type,
      openingBalance: a.openingBalance,
    });
    setFormOpen(true);
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (busy || !form.name.trim()) return;
    setConfirmSave(true);
  };

  const saveAccount = async () => {
    if (busy) return;
    setBusy(true);
    try {
      await upsertAccount(form, editId ?? undefined);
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

  return (
    <div>
      <PageHeader
        title={dict.accounts}
        subtitle={dict.accountsSub}
        actions={
          <>
            <button type="button" className="btn btn-ghost" onClick={() => window.print()}>
              {dict.printCashBook}
            </button>
            {canWrite ? (
              <>
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => {
                    setFromAccountId(state.accounts[0]?.id ?? '');
                    setToAccountId(state.accounts[1]?.id ?? state.accounts[0]?.id ?? '');
                    setMoveAmount(0);
                    setMoveNote('');
                    setTransferOpen(true);
                  }}
                >
                  {dict.transferMoney}
                </button>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => {
                    setEditId(null);
                    setForm(empty());
                    setFormOpen(true);
                  }}
                >
                  {dict.addAccount}
                </button>
              </>
            ) : null}
          </>
        }
      />

      <div className="note-banner">{dict.balanceMovesNote}</div>

      <div className="account-grid">
        {state.accounts.map((a) => (
          <div
            key={a.id}
            className={`account-card${live?.id === a.id ? ' selected' : ''}`}
            onClick={() => setSelected(a)}
          >
            <div className="panel-head">
              <strong>{a.name}</strong>
              <span className="chip">{a.type}</span>
            </div>
            <div className="page-sub">{a.nameUr}</div>
            <div className="page-sub">{dict.currentBalance}</div>
            <div className="value">
              <Money value={formatRs(a.balance)} />
            </div>
            {canWrite ? (
              <div style={{ display: 'flex', gap: '0.35rem', marginTop: '0.6rem' }}>
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelected(a);
                    setDepositAmount(0);
                    setDepositNote('');
                    setDepositOpen(true);
                  }}
                >
                  {dict.addMoney}
                </button>
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelected(a);
                    setMoveAmount(0);
                    setMoveNote('');
                    setDrawOpen(true);
                  }}
                >
                  {dict.ownerDrawing}
                </button>
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={(e) => {
                    e.stopPropagation();
                    startEdit(a);
                  }}
                >
                  {dict.edit}
                </button>
                <button
                  type="button"
                  className="btn btn-danger-soft"
                  onClick={(e) => {
                    e.stopPropagation();
                    setDeleteId(a.id);
                  }}
                >
                  {dict.delete}
                </button>
              </div>
            ) : null}
          </div>
        ))}
      </div>

      {live ? (
        <section className="panel">
          <div className="panel-head">
            <h3>
              {live.name} — {dict.accountLedger}
            </h3>
            <span className="page-sub">
              <Money value={formatRs(live.balance)} />
            </span>
          </div>
          {txnLoading ? (
            <TableSkeleton rows={4} />
          ) : txns.length === 0 ? (
            <EmptyState message={dict.accountLedgerEmpty} />
          ) : (
            <div className="table-wrap" style={{ marginTop: '1rem' }}>
              <table>
                <thead>
                  <tr>
                    <th>{dict.date}</th>
                    <th>{dict.type}</th>
                    <th>{dict.note}</th>
                    <th>{dict.cashIn}</th>
                    <th>{dict.cashOut}</th>
                    <th>{dict.closingBalance}</th>
                  </tr>
                </thead>
                <tbody>
                  {txns.map((txn) => {
                    const move = cashMove(txn);
                    return (
                      <tr key={txn.id}>
                        <td>{new Date(txn.date).toLocaleString('en-PK')}</td>
                        <td>{txnLabel(txn.type, dict)}</td>
                        <td>{txnNoteLabel(txn.note, txn.type, dict) || '—'}</td>
                        <td>{move.cashIn ? <Money value={formatRs(move.cashIn)} /> : '—'}</td>
                        <td>{move.cashOut ? <Money value={formatRs(move.cashOut)} /> : '—'}</td>
                        <td>{move.closing == null ? '—' : <Money value={formatRs(move.closing)} />}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      ) : null}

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
            <button type="submit" form="account-form" className="btn btn-primary" disabled={busy}>
              {busy ? dict.loading : dict.save}
            </button>
          </>
        }
      >
        <form id="account-form" className="form-grid" onSubmit={submit}>
          <Field label={dict.name}>
            <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
          </Field>
          <Field label={dict.nameUr}>
            <input value={form.nameUr} onChange={(e) => setForm({ ...form, nameUr: e.target.value })} />
          </Field>
          <Field label={dict.type}>
            <select
              value={form.type}
              onChange={(e) => setForm({ ...form, type: e.target.value as Account['type'] })}
            >
              <option value="CASH">CASH</option>
              <option value="BANK">BANK</option>
              <option value="WALLET">WALLET</option>
            </select>
          </Field>
          <Field label={dict.openingBalance} hint={editId ? dict.balanceLocked : undefined}>
            <input
              type="number"
              min={0}
              value={form.openingBalance}
              disabled={Boolean(editId)}
              onChange={(e) => setForm({ ...form, openingBalance: Number(e.target.value) })}
            />
          </Field>
        </form>
      </Modal>

      <Modal
        open={depositOpen}
        title={dict.addMoney}
        subtitle={live ? live.name : dict.addMoneyHint}
        onClose={() => {
          if (!busy) setDepositOpen(false);
        }}
        footer={
          <>
            <button type="button" className="btn btn-ghost" onClick={() => setDepositOpen(false)} disabled={busy}>
              {dict.cancel}
            </button>
            <button
              type="button"
              className="btn btn-primary"
              disabled={busy || depositAmount <= 0 || !live}
              onClick={() => setConfirmDeposit(true)}
            >
              {busy ? dict.loading : dict.save}
            </button>
          </>
        }
      >
        <div className="form-grid">
          <Field label={dict.amount} hint={dict.addMoneyHint}>
            <input
              type="number"
              min={1}
              value={depositAmount}
              onChange={(e) => setDepositAmount(Number(e.target.value))}
            />
          </Field>
          <Field label={dict.note}>
            <input value={depositNote} onChange={(e) => setDepositNote(e.target.value)} />
          </Field>
        </div>
      </Modal>

      <Modal
        open={transferOpen}
        title={dict.transferMoney}
        onClose={() => {
          if (!busy) setTransferOpen(false);
        }}
        footer={
          <>
            <button type="button" className="btn btn-ghost" onClick={() => setTransferOpen(false)} disabled={busy}>
              {dict.cancel}
            </button>
            <button
              type="button"
              className="btn btn-primary"
              disabled={busy || moveAmount <= 0 || !fromAccountId || !toAccountId || fromAccountId === toAccountId}
              onClick={() => setConfirmTransfer(true)}
            >
              {busy ? dict.loading : dict.save}
            </button>
          </>
        }
      >
        <div className="form-grid">
          <Field label={dict.fromAccount}>
            <select value={fromAccountId} onChange={(e) => setFromAccountId(e.target.value)}>
              {state.accounts.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name} · {formatRs(a.balance)}
                </option>
              ))}
            </select>
          </Field>
          <Field label={dict.toAccount}>
            <select value={toAccountId} onChange={(e) => setToAccountId(e.target.value)}>
              {state.accounts.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name} · {formatRs(a.balance)}
                </option>
              ))}
            </select>
          </Field>
          <Field label={dict.amount}>
            <input type="number" min={1} value={moveAmount} onChange={(e) => setMoveAmount(Number(e.target.value))} />
          </Field>
          <Field label={dict.note}>
            <input value={moveNote} onChange={(e) => setMoveNote(e.target.value)} />
          </Field>
        </div>
      </Modal>

      <Modal
        open={drawOpen}
        title={dict.ownerDrawing}
        subtitle={live ? live.name : undefined}
        onClose={() => {
          if (!busy) setDrawOpen(false);
        }}
        footer={
          <>
            <button type="button" className="btn btn-ghost" onClick={() => setDrawOpen(false)} disabled={busy}>
              {dict.cancel}
            </button>
            <button
              type="button"
              className="btn btn-primary"
              disabled={busy || moveAmount <= 0 || !live}
              onClick={() => setConfirmDraw(true)}
            >
              {busy ? dict.loading : dict.save}
            </button>
          </>
        }
      >
        <div className="form-grid">
          <Field label={dict.amount}>
            <input type="number" min={1} value={moveAmount} onChange={(e) => setMoveAmount(Number(e.target.value))} />
          </Field>
          <Field label={dict.note}>
            <input value={moveNote} onChange={(e) => setMoveNote(e.target.value)} />
          </Field>
        </div>
      </Modal>

      <ConfirmDialog
        open={confirmTransfer}
        title={dict.confirmTransferTitle}
        body={dict.confirmTransferBody}
        confirmLabel={dict.confirm}
        cancelLabel={dict.cancel}
        busyLabel={dict.loading}
        busy={busy}
        onCancel={() => {
          if (!busy) setConfirmTransfer(false);
        }}
        onConfirm={() => {
          if (busy || moveAmount <= 0) return;
          setBusy(true);
          void transferAccount({
            fromAccountId,
            toAccountId,
            amount: moveAmount,
            note: moveNote,
          })
            .then(() => {
              setToast(dict.successSaved);
              setConfirmTransfer(false);
              setTransferOpen(false);
            })
            .catch((err: unknown) => {
              setToast(err instanceof Error ? err.message : dict.apiError);
            })
            .finally(() => setBusy(false));
        }}
      />
      <ConfirmDialog
        open={confirmDraw}
        title={dict.confirmDrawingTitle}
        body={dict.confirmDrawingBody}
        confirmLabel={dict.confirm}
        cancelLabel={dict.cancel}
        busyLabel={dict.loading}
        busy={busy}
        onCancel={() => {
          if (!busy) setConfirmDraw(false);
        }}
        onConfirm={() => {
          if (!live || busy || moveAmount <= 0) return;
          setBusy(true);
          void drawAccount(live.id, { amount: moveAmount, note: moveNote })
            .then(() => {
              setToast(dict.successSaved);
              setConfirmDraw(false);
              setDrawOpen(false);
            })
            .catch((err: unknown) => {
              setToast(err instanceof Error ? err.message : dict.apiError);
            })
            .finally(() => setBusy(false));
        }}
      />
      <ConfirmDialog
        open={confirmDeposit}
        title={dict.confirmDepositTitle}
        body={dict.confirmDepositBody}
        confirmLabel={dict.confirm}
        cancelLabel={dict.cancel}
        busyLabel={dict.loading}
        busy={busy}
        onCancel={() => {
          if (!busy) setConfirmDeposit(false);
        }}
        onConfirm={() => {
          if (!live || busy || depositAmount <= 0) return;
          setBusy(true);
          void depositAccount(live.id, { amount: depositAmount, note: depositNote })
            .then(() => {
              setToast(dict.successSaved);
              setConfirmDeposit(false);
              setDepositOpen(false);
            })
            .catch((err: unknown) => {
              setToast(err instanceof Error ? err.message : dict.apiError);
            })
            .finally(() => setBusy(false));
        }}
      />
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
        onConfirm={() => void saveAccount()}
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
          void deleteAccount(deleteId)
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
