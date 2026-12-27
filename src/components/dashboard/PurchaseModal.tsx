import { useEffect, useMemo, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { ConfirmDialog, Field, Modal, Money, SummaryStrip } from '../ui';
import { useStore } from '../../context/StoreContext';
import { preferredAccountId } from '../../lib/accounts';
import { productLabel } from '../../lib/labels';
import type { PurchaseLine } from '../../lib/types';

type DraftLine = PurchaseLine & { key: string };

export function PurchaseModal({
  open,
  onClose,
  onToast,
}: {
  open: boolean;
  onClose: () => void;
  onToast: (message: string, tone?: 'success' | 'warn' | 'error') => void;
}) {
  const { dict, lang, state, createPurchase, formatRs } = useStore();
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
  const [busy, setBusy] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    setVendorId(state.vendors[0]?.id ?? '');
    setAccountId(defaultAccount);
    setNote('');
    setPaid(0);
    setLines([blankLine()]);
    setConfirmOpen(false);
  }, [open]);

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
    setConfirmOpen(true);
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
      onToast(credit > 0 ? `${dict.successPurchase} · ${dict.balanceUp}` : dict.successPurchase);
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
      title={dict.newPurchase}
      subtitle={dict.tipPurchase}
      onClose={busy ? () => undefined : onClose}
      wide
      footer={
        <>
          <button type="button" className="btn btn-ghost" onClick={onClose} disabled={busy}>
            {dict.cancel}
          </button>
          <button type="submit" form="dash-purchase-form" className="btn btn-primary" disabled={busy}>
            {busy ? dict.loading : dict.save}
          </button>
        </>
      }
    >
      <form id="dash-purchase-form" className="form-grid" onSubmit={(e) => void submit(e)}>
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
                <select value={l.productId} onChange={(e) => updateLine(l.key, { productId: e.target.value })}>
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
          <button type="button" className="btn btn-ghost" onClick={() => setLines((prev) => [...prev, blankLine()])}>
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
            { label: dict.stockIn, value: <span className="chip good">IN</span> },
          ]}
        />
      </form>
    </Modal>
    <ConfirmDialog
      open={confirmOpen}
      title={dict.confirmPurchaseTitle}
      body={dict.confirmPurchaseBody}
      confirmLabel={dict.confirm}
      cancelLabel={dict.cancel}
      busyLabel={dict.loading}
      busy={busy}
      onCancel={() => {
        if (!busy) setConfirmOpen(false);
      }}
      onConfirm={() => void savePurchase()}
    />
    </>
  );
}
