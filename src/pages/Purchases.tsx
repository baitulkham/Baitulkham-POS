import { useEffect, useMemo, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { Toast } from '../components/Toast';
import { ConfirmDialog, EmptyState, Field, Modal, Money, PageHeader, SummaryStrip } from '../components/ui';
import { useStore } from '../context/StoreContext';
import { useQueryFlag } from '../hooks/useQueryFlag';
import { preferredAccountId } from '../lib/accounts';
import { productLabel } from '../lib/labels';
import type { Purchase, PurchaseLine } from '../lib/types';

type DraftLine = PurchaseLine & { key: string };

export function Purchases() {
  const { dict, lang, state, createPurchase, returnPurchase, formatRs } = useStore();
  const purchasable = useMemo(
    () => state.products.filter((p) => p.type === 'RAW_MATERIAL' || p.type === 'TRADE_ITEM'),
    [state.products],
  );
  const defaultAccount = preferredAccountId(state.accounts, true);

  const blankLine = (): DraftLine => ({
    key: String(Date.now()),
    productId: purchasable[0]?.id ?? '',
    qty: 10,
    unitPrice: purchasable[0]?.costPrice ?? 0,
  });

  const [vendorId, setVendorId] = useState(state.vendors[0]?.id ?? '');
  const [accountId, setAccountId] = useState(defaultAccount);
  const [note, setNote] = useState('');
  const [paid, setPaid] = useState(0);
  const [lines, setLines] = useState<DraftLine[]>([blankLine()]);
  const [toast, setToast] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [returnOf, setReturnOf] = useState<Purchase | null>(null);
  const [returnQty, setReturnQty] = useState<Record<string, number>>({});
  const [returnAccountId, setReturnAccountId] = useState(defaultAccount);
  const [refundCash, setRefundCash] = useState(false);
  const [confirmReturn, setConfirmReturn] = useState(false);
  const [confirmSave, setConfirmSave] = useState(false);
  const [busy, setBusy] = useState(false);

  useQueryFlag('new', () => setFormOpen(true));

  useEffect(() => {
    if (!vendorId && state.vendors[0]) setVendorId(state.vendors[0].id);
  }, [state.vendors, vendorId]);

  useEffect(() => {
    if (!accountId && defaultAccount) setAccountId(defaultAccount);
  }, [accountId, defaultAccount]);

  const total = lines.reduce((s, l) => s + l.qty * l.unitPrice, 0);
  const credit = Math.max(0, total - paid);

  const updateLine = (key: string, patch: Partial<DraftLine>) => {
    setLines((prev) =>
      prev.map((l) => {
        if (l.key !== key) return l;
        const next = { ...l, ...patch };
        if (patch.productId) {
          const p = purchasable.find((x) => x.id === patch.productId);
          if (p) next.unitPrice = p.costPrice;
        }
        return next;
      }),
    );
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = lines.filter((l) => l.productId && l.qty > 0);
    if (busy || !clean.length || !vendorId) return;
    setConfirmSave(true);
  };

  const savePurchase = async () => {
    if (busy) return;
    const clean = lines.filter((l) => l.productId && l.qty > 0);
    if (!clean.length || !vendorId) return;
    setBusy(true);
    try {
      await createPurchase({
        vendorId,
        accountId,
        lines: clean.map(({ productId, qty, unitPrice }) => ({ productId, qty, unitPrice })),
        paid,
        note,
      });
      setToast(credit > 0 ? `${dict.successPurchase} · ${dict.balanceUp}` : dict.successPurchase);
      setPaid(0);
      setNote('');
      setLines([blankLine()]);
      setFormOpen(false);
      setConfirmSave(false);
    } catch (err) {
      setToast(err instanceof Error ? err.message : dict.apiError);
    } finally {
      setBusy(false);
    }
  };

  const returnLines = returnOf
    ? returnOf.lines
        .map((line) => ({
          productId: line.productId,
          qty: returnQty[line.productId] ?? 0,
          left: line.qtyReturnable ?? line.qty,
        }))
        .filter((line) => line.qty > 0)
    : [];

  const doReturn = async () => {
    if (busy || !returnOf || returnLines.length === 0) return;
    setBusy(true);
    try {
      await returnPurchase(returnOf.id, {
        lines: returnLines.map(({ productId, qty }) => ({ productId, qty })),
        refundCash,
        accountId: returnAccountId,
      });
      setToast(dict.successSaved);
      setReturnOf(null);
      setConfirmReturn(false);
    } catch (err) {
      setToast(err instanceof Error ? err.message : dict.apiError);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <PageHeader
        title={dict.purchases}
        subtitle={dict.tipPurchase}
        actions={
          <button type="button" className="btn btn-primary" onClick={() => setFormOpen(true)}>
            {dict.newPurchase}
          </button>
        }
      />

      <section className="panel">
        <h3>{dict.recentPurchases}</h3>
        {state.purchases.length === 0 ? (
          <EmptyState message={dict.empty} />
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>{dict.when}</th>
                  <th>{dict.vendor}</th>
                  <th>{dict.total}</th>
                  <th>{dict.paidNow}</th>
                  <th>{dict.credit}</th>
                  <th>{dict.status}</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {state.purchases.slice(0, 20).map((p) => {
                  const v = state.vendors.find((x) => x.id === p.vendorId);
                  const creditLeft = p.creditLeft ?? Math.max(0, p.total - p.paid);
                  const canReturn = p.lines.some((line) => (line.qtyReturnable ?? line.qty) > 0);
                  return (
                    <tr key={p.id}>
                      <td>{new Date(p.date).toLocaleString('en-PK')}</td>
                      <td>{v?.name}</td>
                      <td><Money value={formatRs(p.total)} /></td>
                      <td><Money value={formatRs(p.paid)} /></td>
                      <td><Money value={formatRs(creditLeft)} /></td>
                      <td>
                        <span className={`chip ${creditLeft <= 0 ? 'good' : 'warn'}`}>
                          {creditLeft <= 0 ? dict.paid : dict.unpaid}
                        </span>
                      </td>
                      <td>
                        <button
                          type="button"
                          className="btn btn-ghost"
                          disabled={!canReturn}
                          onClick={() => {
                            setReturnOf(p);
                            setReturnQty(
                              Object.fromEntries(
                                p.lines.map((line) => [line.productId, line.qtyReturnable ?? line.qty]),
                              ),
                            );
                            setReturnAccountId(preferredAccountId(state.accounts, true));
                            setRefundCash(false);
                          }}
                        >
                          {dict.purchaseReturn}
                        </button>
                      </td>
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
        title={dict.newPurchase}
        subtitle={dict.tipPurchase}
        onClose={() => {
          if (!busy) setFormOpen(false);
        }}
        wide
        footer={
          <>
            <button type="button" className="btn btn-ghost" onClick={() => setFormOpen(false)} disabled={busy}>
              {dict.cancel}
            </button>
            <button type="submit" form="purchase-form" className="btn btn-primary" disabled={busy}>
              {busy ? dict.loading : dict.save}
            </button>
          </>
        }
      >
        <form id="purchase-form" className="form-grid" onSubmit={submit}>
          <Field label={dict.vendor}>
            <select value={vendorId} onChange={(e) => setVendorId(e.target.value)}>
              {state.vendors.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.name} · {formatRs(v.balance)}
                </option>
              ))}
            </select>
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
          <div className="line-builder">
            {lines.map((l) => (
              <div className="line-row" key={l.key}>
                <Field label={dict.selectProduct}>
                  <select
                    value={l.productId}
                    onChange={(e) => updateLine(l.key, { productId: e.target.value })}
                  >
                    {purchasable.map((p) => (
                      <option key={p.id} value={p.id}>
                        {productLabel(p, lang)} · {dict.segments[p.segment]}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label={dict.qty}>
                  <input
                    type="number"
                    min={1}
                    value={l.qty}
                    onChange={(e) => updateLine(l.key, { qty: Number(e.target.value) })}
                  />
                </Field>
                <Field label={dict.cost}>
                  <input
                    type="number"
                    min={0}
                    value={l.unitPrice}
                    onChange={(e) => updateLine(l.key, { unitPrice: Number(e.target.value) })}
                  />
                </Field>
                <button
                  type="button"
                  className="btn btn-danger-soft"
                  onClick={() => setLines((prev) => prev.filter((x) => x.key !== l.key))}
                  disabled={lines.length === 1}
                >
                  <Trash2 size={16} />
                </button>
              </div>
            ))}
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => setLines((prev) => [...prev, blankLine()])}
            >
              <Plus size={16} /> {dict.addLine}
            </button>
          </div>
          <Field label={`${dict.paidNow} (${dict.zeroCredit})`}>
            <input type="number" min={0} value={paid} onChange={(e) => setPaid(Number(e.target.value))} />
          </Field>
          <Field label={dict.note}>
            <input value={note} onChange={(e) => setNote(e.target.value)} />
          </Field>
          <SummaryStrip
            items={[
              { label: dict.total, value: <Money value={formatRs(total)} /> },
              { label: dict.credit, value: <Money value={formatRs(credit)} /> },
              { label: dict.stockIn, value: <span className="chip good">{dict.dirIn}</span> },
            ]}
          />
        </form>
      </Modal>

      <Modal
        open={Boolean(returnOf)}
        title={dict.purchaseReturn}
        onClose={() => {
          if (!busy) setReturnOf(null);
        }}
        footer={
          <>
            <button type="button" className="btn btn-ghost" onClick={() => setReturnOf(null)} disabled={busy}>
              {dict.cancel}
            </button>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => setConfirmReturn(true)}
              disabled={busy || returnLines.length === 0}
            >
              {busy ? dict.loading : dict.save}
            </button>
          </>
        }
      >
        {returnOf ? (
          <div className="form-grid">
            {returnOf.lines.map((line) => {
              const product = state.products.find((p) => p.id === line.productId);
              const left = line.qtyReturnable ?? line.qty;
              return (
                <Field key={line.productId} label={`${productLabel(product, lang, line.productId)} · ${left}`}>
                  <input
                    type="number"
                    min={0}
                    max={left}
                    step="0.001"
                    value={returnQty[line.productId] ?? 0}
                    onChange={(e) =>
                      setReturnQty((prev) => ({
                        ...prev,
                        [line.productId]: Number(e.target.value),
                      }))
                    }
                  />
                </Field>
              );
            })}
            <Field label={dict.accounts}>
              <select value={returnAccountId} onChange={(e) => setReturnAccountId(e.target.value)}>
                {state.accounts.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name} · {formatRs(a.balance)}
                  </option>
                ))}
              </select>
            </Field>
            <label>
              <input
                type="checkbox"
                checked={refundCash}
                onChange={(e) => setRefundCash(e.target.checked)}
              />{' '}
              {dict.refundCash}
            </label>
          </div>
        ) : null}
      </Modal>

      <ConfirmDialog
        open={confirmSave}
        title={dict.confirmPurchaseTitle}
        body={dict.confirmPurchaseBody}
        confirmLabel={dict.confirm}
        cancelLabel={dict.cancel}
        busyLabel={dict.loading}
        busy={busy}
        onCancel={() => {
          if (!busy) setConfirmSave(false);
        }}
        onConfirm={() => void savePurchase()}
      />
      <ConfirmDialog
        open={confirmReturn}
        title={dict.confirmReturnTitle}
        body={dict.confirmReturnBody}
        confirmLabel={dict.confirm}
        cancelLabel={dict.cancel}
        busyLabel={dict.loading}
        danger
        busy={busy}
        onCancel={() => {
          if (!busy) setConfirmReturn(false);
        }}
        onConfirm={() => void doReturn()}
      />

      <Toast message={toast} onClose={() => setToast(null)} />
    </div>
  );
}
