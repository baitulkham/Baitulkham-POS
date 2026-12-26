import { useMemo, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { Toast } from '../components/Toast';
import { useStore } from '../context/StoreContext';
import type { PurchaseLine } from '../lib/types';

type DraftLine = PurchaseLine & { key: string };

export function Purchases() {
  const { dict, state, createPurchase, formatRs } = useStore();
  const purchasable = useMemo(
    () => state.products.filter((p) => p.type === 'RAW_MATERIAL' || p.type === 'TRADE_ITEM'),
    [state.products],
  );

  const [vendorId, setVendorId] = useState(state.vendors[0]?.id ?? '');
  const [note, setNote] = useState('');
  const [paid, setPaid] = useState(0);
  const [lines, setLines] = useState<DraftLine[]>([
    {
      key: '1',
      productId: purchasable[0]?.id ?? '',
      qty: 10,
      unitPrice: purchasable[0]?.costPrice ?? 0,
    },
  ]);
  const [toast, setToast] = useState<string | null>(null);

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
    if (!clean.length || !vendorId) return;

    createPurchase({
      vendorId,
      lines: clean.map(({ productId, qty, unitPrice }) => ({ productId, qty, unitPrice })),
      paid,
      note,
    });
    setToast(
      credit > 0
        ? `${dict.successPurchase} · ${dict.balanceUp}`
        : dict.successPurchase,
    );
    setPaid(0);
    setNote('');
  };

  return (
    <div>
      <h2 className="page-title">{dict.purchases}</h2>
      <p className="tip">{dict.tipPurchase}</p>

      <div className="grid-2">
        <form className="panel form-grid" onSubmit={submit}>
          <h3>{dict.newPurchase}</h3>

          <div className="field">
            <label>{dict.vendor}</label>
            <select value={vendorId} onChange={(e) => setVendorId(e.target.value)}>
              {state.vendors.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.name} · bal {formatRs(v.balance)}
                </option>
              ))}
            </select>
          </div>

          <div className="line-builder">
            {lines.map((l) => (
              <div className="line-row" key={l.key}>
                <div className="field">
                  <label>{dict.selectProduct}</label>
                  <select
                    value={l.productId}
                    onChange={(e) => updateLine(l.key, { productId: e.target.value })}
                  >
                    {purchasable.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} · {dict.segments[p.segment]}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="field">
                  <label>{dict.qty}</label>
                  <input
                    type="number"
                    min={1}
                    value={l.qty}
                    onChange={(e) => updateLine(l.key, { qty: Number(e.target.value) })}
                  />
                </div>
                <div className="field">
                  <label>{dict.cost}</label>
                  <input
                    type="number"
                    min={0}
                    value={l.unitPrice}
                    onChange={(e) => updateLine(l.key, { unitPrice: Number(e.target.value) })}
                  />
                </div>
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
              onClick={() =>
                setLines((prev) => [
                  ...prev,
                  {
                    key: String(Date.now()),
                    productId: purchasable[0]?.id ?? '',
                    qty: 10,
                    unitPrice: purchasable[0]?.costPrice ?? 0,
                  },
                ])
              }
            >
              <Plus size={16} /> Add line
            </button>
          </div>

          <div className="field">
            <label>{dict.paidNow} (0 = full credit)</label>
            <input
              type="number"
              min={0}
              value={paid}
              onChange={(e) => setPaid(Number(e.target.value))}
            />
          </div>

          <div className="field">
            <label>{dict.note}</label>
            <input value={note} onChange={(e) => setNote(e.target.value)} />
          </div>

          <div className="summary-box">
            <div>
              <div className="k">{dict.total}</div>
              <div className="v">{formatRs(total)}</div>
            </div>
            <div>
              <div className="k">{dict.credit}</div>
              <div className="v">{formatRs(credit)}</div>
            </div>
            <div>
              <div className="k">{dict.stockIn}</div>
              <div className="v chip good">IN</div>
            </div>
          </div>

          <button type="submit" className="btn btn-primary">
            {dict.save}
          </button>
        </form>

        <section className="panel">
          <h3>{dict.recentPurchases}</h3>
          {state.purchases.length === 0 ? (
            <p className="empty">{dict.empty}</p>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>When</th>
                    <th>{dict.vendor}</th>
                    <th>{dict.total}</th>
                    <th>{dict.credit}</th>
                  </tr>
                </thead>
                <tbody>
                  {state.purchases.slice(0, 12).map((p) => {
                    const v = state.vendors.find((x) => x.id === p.vendorId);
                    return (
                      <tr key={p.id}>
                        <td>{new Date(p.date).toLocaleString('en-PK')}</td>
                        <td>{v?.name}</td>
                        <td>{formatRs(p.total)}</td>
                        <td>{formatRs(Math.max(0, p.total - p.paid))}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>

      <Toast message={toast} onClose={() => setToast(null)} />
    </div>
  );
}
