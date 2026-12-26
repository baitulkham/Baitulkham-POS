import { useMemo, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { Toast } from '../components/Toast';
import { useStore } from '../context/StoreContext';
import { isSameDay } from '../lib/db';
import type { SaleLine } from '../lib/types';

type DraftLine = SaleLine & { key: string };

export function Sales() {
  const { dict, state, createSale, formatRs, currentUser } = useStore();
  const isSalesman = currentUser?.role === 'salesman';
  const sellable = useMemo(
    () => state.products.filter((p) => p.type !== 'RAW_MATERIAL' && p.salePrice > 0),
    [state.products],
  );

  const [customerId, setCustomerId] = useState('c1');
  const [note, setNote] = useState('');
  const [paid, setPaid] = useState(0);
  const [lines, setLines] = useState<DraftLine[]>([
    {
      key: '1',
      productId: sellable[0]?.id ?? '',
      qty: 1,
      unitPrice: sellable[0]?.salePrice ?? 0,
    },
  ]);
  const [toast, setToast] = useState<string | null>(null);

  const total = lines.reduce((s, l) => s + l.qty * l.unitPrice, 0);
  const credit = Math.max(0, total - paid);
  const customer = state.customers.find((c) => c.id === customerId);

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

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = lines.filter((l) => l.productId && l.qty > 0);
    if (!clean.length) return;

    for (const l of clean) {
      const p = state.products.find((x) => x.id === l.productId);
      if (!p || p.qtyOnHand < l.qty) {
        setToast(`${p?.name ?? 'Item'}: stock kam hai (${p?.qtyOnHand ?? 0})`);
        return;
      }
    }

    createSale({
      customerId: customerId === 'c1' ? 'c1' : customerId,
      customerName: customer?.name ?? dict.walkIn,
      lines: clean.map(({ productId, qty, unitPrice }) => ({ productId, qty, unitPrice })),
      paid,
      note,
    });
    setToast(dict.successSale);
    setPaid(0);
    setNote('');
    setLines([
      {
        key: String(Date.now()),
        productId: sellable[0]?.id ?? '',
        qty: 1,
        unitPrice: sellable[0]?.salePrice ?? 0,
      },
    ]);
  };

  return (
    <div>
      <h2 className="page-title">{dict.sales}</h2>
      <p className="tip">{dict.tipSale}</p>

      <div className="grid-2">
        <form className="panel form-grid" onSubmit={submit}>
          <h3>{dict.newSale}</h3>

          <div className="field">
            <label>{dict.customer}</label>
            <select value={customerId} onChange={(e) => setCustomerId(e.target.value)}>
              {state.customers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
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
                    {sellable.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({p.qtyOnHand} {p.unit})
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
                  <label>{dict.price}</label>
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
                    productId: sellable[0]?.id ?? '',
                    qty: 1,
                    unitPrice: sellable[0]?.salePrice ?? 0,
                  },
                ])
              }
            >
              <Plus size={16} /> Add line
            </button>
          </div>

          <div className="field">
            <label>{dict.paidNow}</label>
            <input
              type="number"
              min={0}
              value={paid}
              onChange={(e) => setPaid(Number(e.target.value))}
            />
          </div>

          <div className="field">
            <label>{dict.note}</label>
            <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="optional" />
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
              <div className="k">{dict.stockOut}</div>
              <div className="v chip warn">OUT</div>
            </div>
          </div>

          <button type="submit" className="btn btn-primary">
            {dict.save}
          </button>
        </form>

        <section className="panel">
          <h3>{isSalesman ? dict.myTodaySales : dict.recentSales}</h3>
          {(() => {
            const list = state.sales
              .filter((s) => (isSalesman ? isSameDay(s.date) && s.soldByUserId === currentUser?.id : true))
              .slice(0, 12);
            if (list.length === 0) return <p className="empty">{dict.empty}</p>;
            return (
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>When</th>
                      <th>{dict.customer}</th>
                      <th>{dict.total}</th>
                      <th>{dict.paidNow}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {list.map((s) => (
                      <tr key={s.id}>
                        <td>{new Date(s.date).toLocaleString('en-PK')}</td>
                        <td>{s.customerName}</td>
                        <td>{formatRs(s.total)}</td>
                        <td>{formatRs(s.paid)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            );
          })()}
        </section>
      </div>

      <Toast message={toast} onClose={() => setToast(null)} />
    </div>
  );
}
