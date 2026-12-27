import { useEffect, useMemo, useState } from 'react';
import { Minus, Plus, Trash2 } from 'lucide-react';
import { Toast } from '../components/Toast';
import { HeldSales } from '../components/HeldSales';
import { ReceiptSheet } from '../components/ReceiptSheet';
import { SaleCatalog } from '../components/SaleCatalog';
import { SalePayPanel } from '../components/SalePayPanel';
import { ConfirmDialog, EmptyState, Field, Modal, Money, PageHeader } from '../components/ui';
import { useStore } from '../context/StoreContext';
import { useQueryFlag } from '../hooks/useQueryFlag';
import { preferredAccountId } from '../lib/accounts';
import {
  createSaleHoldRequest,
  deleteSaleHoldRequest,
  fetchSaleHolds,
} from '../lib/api';
import { isSameDay } from '../lib/db';
import { productLabel, productSaleLabel } from '../lib/labels';
import { receiptText, whatsappHref } from '../lib/receipt';
import { creditWouldExceed, isPastDue, unitPriceOf } from '../lib/sale-catalog';
import { lineNet, paymentSum, saleReturnValue, ticketTotals } from '../lib/sale-ticket';
import type { Sale, SaleHold, SaleLine, SalePayment, Segment } from '../lib/types';

type DraftLine = SaleLine & { key: string };

export function Sales() {
  const { dict, lang, state, createSale, returnSale, exchangeSale, formatRs, currentUser, can } = useStore();
  const isSalesman = Boolean(currentUser && !can('sales.view_all'));
  const sellable = useMemo(
    () => state.products.filter((p) => p.type !== 'RAW_MATERIAL' && p.salePrice > 0),
    [state.products],
  );
  const [wholesale, setWholesale] = useState(false);

  const defaultAccount = preferredAccountId(state.accounts);
  const [customerId, setCustomerId] = useState('c1');
  const [note, setNote] = useState('');
  const [billDiscount, setBillDiscount] = useState(0);
  const [payments, setPayments] = useState<SalePayment[]>(
    defaultAccount ? [{ accountId: defaultAccount, amount: 0 }] : [],
  );
  const [accountId, setAccountId] = useState(defaultAccount);
  const [lines, setLines] = useState<DraftLine[]>([]);
  const [toast, setToast] = useState<string | null>(null);
  const [tone, setTone] = useState<'success' | 'warn' | 'error'>('success');
  const [creditOpen, setCreditOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [query, setQuery] = useState('');
  const [segment, setSegment] = useState<Segment | 'ALL'>('ALL');
  const [receipt, setReceipt] = useState<Sale | null>(null);
  const [receiptKind, setReceiptKind] = useState<'sale' | 'return'>('sale');
  const [returnOf, setReturnOf] = useState<Sale | null>(null);
  const [exchangeMode, setExchangeMode] = useState(false);
  const [returnQty, setReturnQty] = useState<Record<string, number>>({});
  const [returnAccountId, setReturnAccountId] = useState(defaultAccount);
  const [refundCash, setRefundCash] = useState(false);
  const [exchangeLines, setExchangeLines] = useState<DraftLine[]>([]);
  const [exchangePaid, setExchangePaid] = useState(0);
  const [exchangePick, setExchangePick] = useState('');
  const [confirmReturn, setConfirmReturn] = useState(false);
  const [holds, setHolds] = useState<SaleHold[]>([]);
  const [holdOpen, setHoldOpen] = useState(false);
  const [discardHold, setDiscardHold] = useState<SaleHold | null>(null);
  const [resumedHoldId, setResumedHoldId] = useState<string | null>(null);

  const loadHolds = () => {
    void fetchSaleHolds()
      .then(setHolds)
      .catch(() => setHolds([]));
  };

  useQueryFlag('new', () => {
    document.getElementById('sale-ticket')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  useEffect(() => {
    if (!accountId && defaultAccount) setAccountId(defaultAccount);
  }, [accountId, defaultAccount]);

  useEffect(() => {
    loadHolds();
  }, []);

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

  useEffect(() => {
    setLines((prev) =>
      prev.map((line) => {
        const product = sellable.find((p) => p.id === line.productId);
        return product ? { ...line, unitPrice: unitPriceOf(product, wholesale) } : line;
      }),
    );
  }, [wholesale, sellable]);

  const updateLine = (key: string, patch: Partial<DraftLine>) => {
    setLines((prev) =>
      prev.map((l) => {
        if (l.key !== key) return l;
        const next = { ...l, ...patch };
        if (patch.productId) {
          const p = sellable.find((x) => x.id === patch.productId);
          if (p) next.unitPrice = p.salePrice;
        }
        return next;
      }),
    );
  };

  const notify = (message: string, nextTone: 'success' | 'warn' | 'error' = 'success') => {
    setTone(nextTone);
    setToast(message);
  };

  const saveSale = async () => {
    if (busy) return;
    const clean = lines.filter((l) => l.productId && l.qty > 0);
    if (!clean.length) return;

    for (const l of clean) {
      const p = state.products.find((x) => x.id === l.productId);
      if (!p || p.qtyOnHand < l.qty) {
        notify(`${p ? productLabel(p, lang) : dict.item}: ${dict.stockShort} (${p?.qtyOnHand ?? 0})`, 'error');
        return;
      }
    }

    if (customerId === 'c1' && paid < total) {
      notify(dict.walkInMustPay, 'error');
      return;
    }
    if (creditWouldExceed(customer, Math.max(0, total - paid))) {
      notify(dict.creditLimitExceeded, 'error');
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
        loadHolds();
      }
      notify(dict.successSale);
      setReceiptKind('sale');
      setReceipt(saved);
      setWholesale(false);
      setBillDiscount(0);
      setNote('');
      setLines([]);
      setCreditOpen(false);
      setConfirmOpen(false);
    } catch (err) {
      notify(err instanceof Error ? err.message : dict.apiError, 'error');
    } finally {
      setBusy(false);
    }
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (busy || lines.length === 0) return;
    if (creditWouldExceed(customer, credit)) {
      notify(dict.creditLimitExceeded, 'error');
      return;
    }
    if (customerId !== 'c1' && paid < total) {
      setCreditOpen(true);
      return;
    }
    setConfirmOpen(true);
  };

  const list = state.sales
    .filter((s) => (isSalesman ? isSameDay(s.date) && s.soldByUserId === currentUser?.id : true))
    .slice(0, 12);

  const canReturn = can('sales.create');
  const returnLines = returnOf
    ? returnOf.lines
        .map((line) => ({
          productId: line.productId,
          qty: returnQty[line.productId] ?? 0,
          left: line.qtyReturnable ?? line.qty,
        }))
        .filter((line) => line.qty > 0)
    : [];
  const returnTotal = returnOf
    ? returnLines.reduce((sum, line) => sum + saleReturnValue(returnOf, line.productId, line.qty), 0)
    : 0;
  const newTotal = exchangeLines.reduce((sum, line) => sum + line.qty * line.unitPrice, 0);
  const net = newTotal - returnTotal;

  const openReturn = (sale: Sale, exchange: boolean) => {
    setReturnOf(sale);
    setExchangeMode(exchange);
    setReturnQty(
      Object.fromEntries(sale.lines.map((line) => [line.productId, line.qtyReturnable ?? line.qty])),
    );
    setReturnAccountId(preferredAccountId(state.accounts, true));
    const unpaid = sale.creditLeft ?? Math.max(0, sale.total - sale.paid);
    setRefundCash(sale.customerId === 'c1' || unpaid <= 0);
    setExchangeLines([]);
    setExchangePaid(0);
    setExchangePick(sellable[0]?.id ?? '');
  };

  const addExchangeProduct = () => {
    const product = sellable.find((p) => p.id === exchangePick);
    if (!product) return;
    setExchangeLines((prev) => {
      const existing = prev.find((line) => line.productId === product.id);
      if (existing) {
        return prev.map((line) => (line.productId === product.id ? { ...line, qty: line.qty + 1 } : line));
      }
      return [...prev, { key: String(Date.now()), productId: product.id, qty: 1, unitPrice: product.salePrice }];
    });
  };

  const doReturnOrExchange = async () => {
    if (busy || !returnOf || returnLines.length === 0) return;
    if (exchangeMode && exchangeLines.length === 0) return;
    if (exchangeMode && returnOf.customerId === 'c1' && exchangePaid < Math.max(0, net)) {
      notify(dict.walkInMustPay, 'error');
      return;
    }
    for (const line of exchangeLines) {
      const product = state.products.find((p) => p.id === line.productId);
      const returnedSame = returnLines.find((row) => row.productId === line.productId)?.qty ?? 0;
      if (!product || product.qtyOnHand + returnedSame < line.qty) {
        notify(`${product ? productLabel(product, lang) : dict.item}: ${dict.stockShort} (${product?.qtyOnHand ?? 0})`, 'error');
        return;
      }
    }
    setBusy(true);
    try {
      if (exchangeMode) {
        await exchangeSale(returnOf.id, {
          returnLines: returnLines.map(({ productId, qty }) => ({ productId, qty })),
          newLines: exchangeLines.map(({ productId, qty, unitPrice }) => ({ productId, qty, unitPrice })),
          paid: exchangePaid,
          refundCash,
          accountId: returnAccountId,
        });
        notify(dict.successExchange);
        setReceiptKind('sale');
        setReceipt({
          ...returnOf,
          date: new Date().toISOString(),
          lines: exchangeLines.map(({ productId, qty, unitPrice }) => ({
            productId,
            qty,
            unitPrice,
            discount: 0,
          })),
          total: newTotal,
          paid: exchangePaid,
        });
      } else {
        await returnSale(returnOf.id, {
          lines: returnLines.map(({ productId, qty }) => ({ productId, qty })),
          refundCash,
          accountId: returnAccountId,
        });
        notify(dict.successSaleReturn);
        setReceiptKind('return');
        setReceipt({
          ...returnOf,
          date: new Date().toISOString(),
          lines: returnLines.map(({ productId, qty }) => {
            const original = returnOf.lines.find((line) => line.productId === productId);
            return {
              productId,
              qty,
              unitPrice: original?.unitPrice ?? 0,
              discount: 0,
            };
          }),
          total: returnTotal,
          paid: refundCash ? returnTotal : 0,
        });
      }
      setReturnOf(null);
      setConfirmReturn(false);
    } catch (err) {
      notify(err instanceof Error ? err.message : dict.apiError, 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <PageHeader title={dict.salesCounter} subtitle={dict.salesCounterSub} />

      <div className="sale-layout">
        <section className="panel">
          <SaleCatalog
            products={state.products}
            wholesale={wholesale}
            query={query}
            onQuery={setQuery}
            segment={segment}
            onSegment={setSegment}
            ticketIds={lines.map((line) => line.productId)}
            onAdd={addProduct}
          />
        </section>

        <section className="panel sale-ticket" id="sale-ticket">
          <div className="panel-head">
            <h3>{dict.saleTicket}</h3>
            <span className="chip warn">{dict.stockOut}</span>
          </div>
          <form className="form-grid" onSubmit={submit}>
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
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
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

            <div className="held-actions">
              <button
                type="button"
                className="btn"
                disabled={busy || lines.length === 0}
                onClick={() => setHoldOpen(true)}
              >
                {dict.holdSale}
              </button>
              <button type="submit" className="btn btn-primary" disabled={busy || lines.length === 0}>
                {busy ? dict.loading : dict.save}
              </button>
            </div>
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
          setPayments(hold.payments.length ? hold.payments : defaultAccount ? [{ accountId: defaultAccount, amount: 0 }] : []);
          setLines(
            hold.lines.map((line, index) => ({
              ...line,
              key: `${hold.id}-${index}`,
            })),
          );
          setResumedHoldId(hold.id);
        }}
        onDiscard={setDiscardHold}
      />

      <section className="panel" style={{ marginTop: '1rem' }}>
        <h3>{isSalesman ? dict.myTodaySales : dict.recentSales}</h3>
        {list.length === 0 ? (
          <EmptyState message={dict.empty} />
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>{dict.when}</th>
                  <th>{dict.customer}</th>
                  <th>{dict.total}</th>
                  <th>{dict.paidNow}</th>
                  <th>{dict.remaining}</th>
                  <th>{dict.status}</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {list.map((s) => {
                  const left = s.lines.some((line) => (line.qtyReturnable ?? line.qty) > 0);
                  const remaining = s.creditLeft ?? Math.max(0, s.total - s.paid);
                  return (
                    <tr key={s.id}>
                      <td>{new Date(s.date).toLocaleString('en-PK')}</td>
                      <td>{s.customerName}</td>
                      <td>
                        <Money value={formatRs(s.total)} />
                      </td>
                      <td>
                        <Money value={formatRs(s.paid)} />
                      </td>
                      <td>
                        <Money value={formatRs(remaining)} />
                      </td>
                      <td>
                        <span className={`chip ${remaining <= 0 ? 'good' : 'warn'}`}>
                          {remaining <= 0 ? dict.paid : dict.credit}
                        </span>
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                          <button
                            type="button"
                            className="btn btn-ghost"
                            onClick={() => {
                              setReceiptKind('sale');
                              setReceipt(s);
                            }}
                          >
                            {dict.reprintReceipt}
                          </button>
                          {canReturn ? (
                            <>
                              <button
                                type="button"
                                className="btn btn-ghost"
                                disabled={!left}
                                onClick={() => openReturn(s, false)}
                              >
                                {dict.saleReturn}
                              </button>
                              <button
                                type="button"
                                className="btn btn-ghost"
                                disabled={!left}
                                onClick={() => openReturn(s, true)}
                              >
                                {dict.exchange}
                              </button>
                            </>
                          ) : null}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <ConfirmDialog
        open={creditOpen}
        title={dict.confirmCreditTitle}
        body={`${dict.confirmCreditBody} ${formatRs(credit)}`}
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
              notify(dict.successHold);
            } catch (err) {
              notify(err instanceof Error ? err.message : dict.apiError, 'error');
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
              notify(err instanceof Error ? err.message : dict.apiError, 'error');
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
                      kind: receiptKind,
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
        {receipt ? <ReceiptSheet sale={receipt} kind={receiptKind} /> : null}
      </Modal>

      <Modal
        open={Boolean(returnOf)}
        title={exchangeMode ? dict.exchange : dict.saleReturn}
        onClose={() => {
          if (!busy) setReturnOf(null);
        }}
        wide={exchangeMode}
        footer={
          <>
            <button type="button" className="btn btn-ghost" onClick={() => setReturnOf(null)} disabled={busy}>
              {dict.cancel}
            </button>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => setConfirmReturn(true)}
              disabled={busy || returnLines.length === 0 || (exchangeMode && exchangeLines.length === 0)}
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
                <Field key={line.productId} label={`${productLabel(product, lang, line.productId)} · ${dict.returnQty} ${left}`}>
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
            {exchangeMode ? (
              <>
                <strong>{dict.exchangeNewItems}</strong>
                <div style={{ display: 'flex', gap: 8, alignItems: 'end' }}>
                  <Field label={dict.item}>
                    <select value={exchangePick} onChange={(e) => setExchangePick(e.target.value)}>
                      {sellable.map((p) => (
                        <option key={p.id} value={p.id}>
                          {productSaleLabel(p, lang)} · {formatRs(p.salePrice)}
                        </option>
                      ))}
                    </select>
                  </Field>
                  <button type="button" className="btn btn-ghost" onClick={addExchangeProduct}>
                    {dict.add}
                  </button>
                </div>
                {exchangeLines.map((line) => {
                  const product = sellable.find((p) => p.id === line.productId);
                  return (
                    <div className="ticket-line" key={line.key}>
                      <strong>{productSaleLabel(product, lang, dict.item)}</strong>
                      <div className="qty-step">
                        <button
                          type="button"
                          onClick={() =>
                            setExchangeLines((prev) =>
                              prev.map((row) =>
                                row.key === line.key ? { ...row, qty: Math.max(1, row.qty - 1) } : row,
                              ),
                            )
                          }
                        >
                          <Minus size={14} />
                        </button>
                        <span>{line.qty}</span>
                        <button
                          type="button"
                          onClick={() =>
                            setExchangeLines((prev) =>
                              prev.map((row) => (row.key === line.key ? { ...row, qty: row.qty + 1 } : row)),
                            )
                          }
                        >
                          <Plus size={14} />
                        </button>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <Money value={formatRs(line.qty * line.unitPrice)} />
                        <button
                          type="button"
                          className="btn btn-danger-soft"
                          onClick={() => setExchangeLines((prev) => prev.filter((row) => row.key !== line.key))}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  );
                })}
                <Field label={dict.paidNow}>
                  <input
                    type="number"
                    min={0}
                    value={exchangePaid}
                    onChange={(e) => setExchangePaid(Number(e.target.value))}
                  />
                </Field>
                <p className="note-banner">
                  {net >= 0 ? dict.netDue : dict.netRefund}{' '}
                  <Money value={formatRs(Math.abs(net))} />
                </p>
              </>
            ) : null}
            <Field label={dict.accounts}>
              <select value={returnAccountId} onChange={(e) => setReturnAccountId(e.target.value)}>
                {state.accounts.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name} · {formatRs(a.balance)}
                  </option>
                ))}
              </select>
            </Field>
            {returnOf.customerId !== 'c1' ? (
              <label>
                <input
                  type="checkbox"
                  checked={refundCash}
                  onChange={(e) => setRefundCash(e.target.checked)}
                />{' '}
                {refundCash ? dict.refundCash : dict.refundUdhaar}
              </label>
            ) : (
              <p className="page-sub">{dict.refundCash}</p>
            )}
            <p className="page-sub">
              {dict.saleReturn}: <Money value={formatRs(returnTotal)} />
            </p>
          </div>
        ) : null}
      </Modal>

      <ConfirmDialog
        open={confirmReturn}
        title={exchangeMode ? dict.confirmExchangeTitle : dict.confirmSaleReturnTitle}
        body={exchangeMode ? dict.confirmExchangeBody : dict.confirmSaleReturnBody}
        confirmLabel={dict.confirm}
        cancelLabel={dict.cancel}
        busyLabel={dict.loading}
        danger
        busy={busy}
        onCancel={() => {
          if (!busy) setConfirmReturn(false);
        }}
        onConfirm={() => void doReturnOrExchange()}
      />

      <Toast message={toast} tone={tone} onClose={() => setToast(null)} />
    </div>
  );
}
