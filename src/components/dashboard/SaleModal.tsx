import { useEffect, useMemo, useState } from 'react';
import { Minus, Plus, Trash2 } from 'lucide-react';
import { HeldSales } from '../HeldSales';
import { ReceiptSheet } from '../ReceiptSheet';
import { SaleCatalog } from '../SaleCatalog';
import { SalePayPanel } from '../SalePayPanel';
import { ConfirmDialog, EmptyState, Field, Modal, Money } from '../ui';
import { useStore } from '../../context/StoreContext';
import { preferredAccountId } from '../../lib/accounts';
import { createSaleHoldRequest, deleteSaleHoldRequest, fetchSaleHolds } from '../../lib/api';
import { productSaleLabel } from '../../lib/labels';
import { receiptText, whatsappHref } from '../../lib/receipt';
import { creditWouldExceed, isPastDue, unitPriceOf } from '../../lib/sale-catalog';
import { lineNet, paymentSum, ticketTotals } from '../../lib/sale-ticket';
import type { Sale, SaleHold, SaleLine, SalePayment, Segment } from '../../lib/types';

type DraftLine = SaleLine & { key: string };

export function SaleModal({
  open,
  onClose,
  onToast,
}: {
  open: boolean;
  onClose: () => void;
  onToast: (message: string, tone?: 'success' | 'warn' | 'error') => void;
}) {
  const { dict, lang, state, createSale, formatRs } = useStore();
  const sellable = useMemo(
    () => state.products.filter((p) => p.type !== 'RAW_MATERIAL' && p.salePrice > 0),
    [state.products],
  );
  const defaultAccount = preferredAccountId(state.accounts);
  const [customerId, setCustomerId] = useState('c1');
  const [note, setNote] = useState('');
  const [billDiscount, setBillDiscount] = useState(0);
  const [wholesale, setWholesale] = useState(false);
  const [payments, setPayments] = useState<SalePayment[]>(
    defaultAccount ? [{ accountId: defaultAccount, amount: 0 }] : [],
  );
  const [accountId, setAccountId] = useState(defaultAccount);
  const [lines, setLines] = useState<DraftLine[]>([]);
  const [creditOpen, setCreditOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [query, setQuery] = useState('');
  const [segment, setSegment] = useState<Segment | 'ALL'>('ALL');
  const [receipt, setReceipt] = useState<Sale | null>(null);
  const [holds, setHolds] = useState<SaleHold[]>([]);
  const [holdOpen, setHoldOpen] = useState(false);
  const [discardHold, setDiscardHold] = useState<SaleHold | null>(null);
  const [resumedHoldId, setResumedHoldId] = useState<string | null>(null);

  const loadHolds = () => {
    void fetchSaleHolds()
      .then(setHolds)
      .catch(() => setHolds([]));
  };

  useEffect(() => {
    if (!open) return;
    setCustomerId('c1');
    setNote('');
    setBillDiscount(0);
    setWholesale(false);
    setPayments(defaultAccount ? [{ accountId: defaultAccount, amount: 0 }] : []);
    setAccountId(defaultAccount);
    setLines([]);
    setQuery('');
    setSegment('ALL');
    setCreditOpen(false);
    setConfirmOpen(false);
    setHoldOpen(false);
    setDiscardHold(null);
    setResumedHoldId(null);
    loadHolds();
  }, [open]);

  const { total } = ticketTotals(lines, billDiscount);
  const paid = paymentSum(payments);
  const credit = Math.max(0, total - paid);
  const customer = state.customers.find((c) => c.id === customerId);

  useEffect(() => {
    setPayments((prev) => {
      const account = prev[0]?.accountId || defaultAccount;
      if (!account) return prev;
      if (prev.length === 0 || prev.length === 1) return [{ accountId: account, amount: total }];
      return prev;
    });
    setAccountId(payments[0]?.accountId || defaultAccount);
  }, [total, customerId, defaultAccount]);

  useEffect(() => {
    setLines((prev) =>
      prev.map((line) => {
        const product = sellable.find((p) => p.id === line.productId);
        return product ? { ...line, unitPrice: unitPriceOf(product, wholesale) } : line;
      }),
    );
  }, [wholesale, sellable]);

  const addProduct = (productId: string) => {
    const product = sellable.find((p) => p.id === productId);
    if (!product) return;
    setLines((prev) => {
      const existing = prev.find((l) => l.productId === productId);
      if (existing) {
        return prev.map((l) => (l.productId === productId ? { ...l, qty: l.qty + 1 } : l));
      }
      return [...prev, { key: String(Date.now()), productId, qty: 1, unitPrice: unitPriceOf(product, wholesale), discount: 0 }];
    });
  };

  const updateLine = (key: string, patch: Partial<DraftLine>) => {
    setLines((prev) =>
      prev.map((l) => {
        if (l.key !== key) return l;
        return { ...l, ...patch };
      }),
    );
  };

  const saveSale = async () => {
    if (busy) return;
    const clean = lines.filter((l) => l.productId && l.qty > 0);
    if (!clean.length) return;

    for (const l of clean) {
      const p = state.products.find((x) => x.id === l.productId);
      if (!p || p.qtyOnHand < l.qty) {
        onToast(`${p?.name ?? dict.item}: ${dict.stockShort} (${p?.qtyOnHand ?? 0})`, 'error');
        return;
      }
    }

    if (customerId === 'c1' && paid < total) {
      onToast(dict.walkInMustPay, 'error');
      return;
    }
    if (creditWouldExceed(customer, credit)) {
      onToast(dict.creditLimitExceeded, 'error');
      return;
    }

    setBusy(true);
    try {
      const saved = await createSale({
        customerId: customerId === 'c1' ? 'c1' : customerId,
        customerName: customer?.name ?? dict.walkIn,
        accountId: payments[0]?.accountId || accountId,
        lines: clean.map(({ productId, qty, unitPrice, discount }) => ({
          productId,
          qty,
          unitPrice,
          discount: discount ?? 0,
        })),
        paid,
        discount: billDiscount,
        payments: payments.filter((row) => row.amount > 0),
        wholesale,
        note,
      });
      if (resumedHoldId) {
        await deleteSaleHoldRequest(resumedHoldId).catch(() => undefined);
        setResumedHoldId(null);
      }
      onToast(dict.successSale);
      setReceipt(saved);
      setLines([]);
      setNote('');
      setCreditOpen(false);
      setConfirmOpen(false);
      onClose();
    } catch (err) {
      onToast(err instanceof Error ? err.message : dict.apiError, 'error');
    } finally {
      setBusy(false);
    }
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (busy || lines.length === 0) return;
    if (customerId !== 'c1' && paid < total) {
      setCreditOpen(true);
      return;
    }
    setConfirmOpen(true);
  };

  return (
    <>
      <Modal
        open={open}
        title={dict.newSale}
        subtitle={dict.salesCounterSub}
        onClose={busy ? () => undefined : onClose}
        size="sale"
        footer={
          <>
            <button type="button" className="btn btn-ghost" onClick={onClose} disabled={busy}>
              {dict.cancel}
            </button>
            <button
              type="button"
              className="btn"
              disabled={busy || lines.length === 0}
              onClick={() => setHoldOpen(true)}
            >
              {dict.holdSale}
            </button>
            <button type="submit" form="dash-sale-form" className="btn btn-primary" disabled={busy || lines.length === 0}>
              {busy ? dict.loading : dict.save}
            </button>
          </>
        }
      >
        <div className="sale-modal-layout">
          <section className="sale-modal-catalog">
            <SaleCatalog
              products={state.products}
              wholesale={wholesale}
              query={query}
              onQuery={setQuery}
              segment={segment}
              onSegment={setSegment}
              ticketIds={lines.map((line) => line.productId)}
              compact
              onAdd={addProduct}
            />
          </section>

          <section className="sale-ticket sale-modal-ticket">
            <div className="panel-head">
              <h3>{dict.saleTicket}</h3>
              <span className="chip warn">{dict.stockOut}</span>
            </div>
            <form id="dash-sale-form" className="form-grid" onSubmit={submit}>
              <Field label={dict.customer}>
                <select value={customerId} onChange={(e) => setCustomerId(e.target.value)}>
                  {state.customers.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </Field>
              <label>
                <input type="checkbox" checked={wholesale} onChange={(e) => setWholesale(e.target.checked)} />{' '}
                {dict.wholesaleBill}
              </label>
              {lines.length === 0 ? <EmptyState message={dict.empty} /> : null}
              {lines.map((l) => {
                const product = sellable.find((p) => p.id === l.productId);
                return (
                  <div className="ticket-line" key={l.key}>
                    <div>
                      <strong>{productSaleLabel(product, lang, dict.item)}</strong>
                      <div className="page-sub">
                        <Money value={formatRs(l.unitPrice)} />
                      </div>
                      <input
                        className="item-discount"
                        type="number"
                        min={0}
                        value={l.discount ?? 0}
                        aria-label={dict.itemDiscount}
                        onChange={(e) =>
                          updateLine(l.key, { discount: Math.max(0, Math.round(Number(e.target.value) || 0)) })
                        }
                      />
                    </div>
                    <div className="qty-step">
                      <button type="button" onClick={() => updateLine(l.key, { qty: Math.max(1, l.qty - 1) })}>
                        <Minus size={14} />
                      </button>
                      <span>{l.qty}</span>
                      <button type="button" onClick={() => updateLine(l.key, { qty: l.qty + 1 })}>
                        <Plus size={14} />
                      </button>
                    </div>
                    <div className="ticket-line-total">
                      <Money value={formatRs(lineNet(l))} />
                      <button
                        type="button"
                        className="btn btn-danger-soft"
                        onClick={() => setLines((prev) => prev.filter((x) => x.key !== l.key))}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                );
              })}
              <Field label={dict.note}>
                <input value={note} onChange={(e) => setNote(e.target.value)} placeholder={dict.optional} />
              </Field>
              <SalePayPanel
                total={total}
                payments={payments}
                billDiscount={billDiscount}
                onPayments={setPayments}
                onBillDiscount={setBillDiscount}
              />
              {customerId !== 'c1' && credit > 0 ? (
                <p className="note-banner">
                  {customer?.name} · {dict.credit} <Money value={formatRs(credit)} />
                </p>
              ) : null}
              {isPastDue(customer) ? <p className="note-banner">{dict.pastDue}</p> : null}
              {creditWouldExceed(customer, credit) ? (
                <p className="note-banner">{dict.creditLimitExceeded}</p>
              ) : null}
            </form>
          </section>
        </div>
        <HeldSales
          holds={holds}
          busy={busy}
          onResume={(hold) => {
            setCustomerId(hold.customerId || 'c1');
            setNote(hold.note);
            setBillDiscount(hold.discount ?? 0);
            setWholesale(Boolean(hold.wholesale));
            setPayments(
              hold.payments.length ? hold.payments : defaultAccount ? [{ accountId: defaultAccount, amount: 0 }] : [],
            );
            setLines(hold.lines.map((line, index) => ({ ...line, key: `${hold.id}-${index}` })));
            setResumedHoldId(hold.id);
          }}
          onDiscard={setDiscardHold}
        />
      </Modal>

      <ConfirmDialog
        open={creditOpen}
        title={dict.confirmCreditTitle}
        body={`${dict.confirmCreditBody} ${formatRs(credit)}${isPastDue(customer) ? ` · ${dict.pastDue}` : ''}`}
        confirmLabel={dict.confirm}
        cancelLabel={dict.cancel}
        busyLabel={dict.loading}
        busy={busy}
        onCancel={() => {
          if (!busy) setCreditOpen(false);
        }}
        onConfirm={() => void saveSale()}
      />

      <ConfirmDialog
        open={confirmOpen}
        title={dict.confirmSaleTitle}
        body={dict.confirmSaleBody}
        confirmLabel={dict.confirm}
        cancelLabel={dict.cancel}
        busyLabel={dict.loading}
        busy={busy}
        onCancel={() => {
          if (!busy) setConfirmOpen(false);
        }}
        onConfirm={() => void saveSale()}
      />
      <ConfirmDialog
        open={holdOpen}
        title={dict.confirmHoldTitle}
        body={dict.confirmHoldBody}
        confirmLabel={dict.holdSale}
        cancelLabel={dict.cancel}
        busyLabel={dict.loading}
        busy={busy}
        onCancel={() => {
          if (!busy) setHoldOpen(false);
        }}
        onConfirm={() => {
          void (async () => {
            if (busy || lines.length === 0) return;
            setBusy(true);
            try {
              await createSaleHoldRequest({
                customerId: customerId === 'c1' ? 'c1' : customerId,
                customerName: customer?.name ?? dict.walkIn,
                discount: billDiscount,
                wholesale,
                payments: payments.filter((row) => row.amount > 0),
                lines: lines.map(({ productId, qty, unitPrice, discount }) => ({
                  productId,
                  qty,
                  unitPrice,
                  discount: discount ?? 0,
                })),
                note,
              });
              if (resumedHoldId) await deleteSaleHoldRequest(resumedHoldId).catch(() => undefined);
              setResumedHoldId(null);
              setHoldOpen(false);
              setBillDiscount(0);
              setWholesale(false);
              setNote('');
              setLines([]);
              loadHolds();
              onToast(dict.successHold);
            } catch (err) {
              onToast(err instanceof Error ? err.message : dict.apiError, 'error');
            } finally {
              setBusy(false);
            }
          })();
        }}
      />
      <ConfirmDialog
        open={Boolean(discardHold)}
        title={dict.confirmDiscardHoldTitle}
        body={dict.confirmDiscardHoldBody}
        confirmLabel={dict.discardHold}
        cancelLabel={dict.cancel}
        busyLabel={dict.loading}
        busy={busy}
        onCancel={() => {
          if (!busy) setDiscardHold(null);
        }}
        onConfirm={() => {
          void (async () => {
            if (!discardHold || busy) return;
            setBusy(true);
            try {
              await deleteSaleHoldRequest(discardHold.id);
              if (resumedHoldId === discardHold.id) setResumedHoldId(null);
              setDiscardHold(null);
              loadHolds();
            } catch (err) {
              onToast(err instanceof Error ? err.message : dict.apiError, 'error');
            } finally {
              setBusy(false);
            }
          })();
        }}
      />

      <Modal
        open={Boolean(receipt)}
        title={dict.receipt}
        onClose={() => setReceipt(null)}
        footer={
          <>
            <button type="button" className="btn btn-ghost" onClick={() => setReceipt(null)}>
              {dict.close}
            </button>
            <button
              type="button"
              className="btn"
              onClick={() => {
                if (!receipt) return;
                const phone = state.customers.find((c) => c.id === receipt.customerId)?.phone ?? '';
                window.open(
                  whatsappHref(
                    phone,
                    receiptText({
                      sale: receipt,
                      products: state.products,
                      settings: state.settings,
                      dict,
                      lang,
                    }),
                  ),
                  '_blank',
                  'noopener',
                );
              }}
            >
              {dict.whatsapp}
            </button>
            <button type="button" className="btn btn-primary" onClick={() => window.print()}>
              {dict.printReceipt}
            </button>
          </>
        }
      >
        {receipt ? <ReceiptSheet sale={receipt} /> : null}
      </Modal>
    </>
  );
}
