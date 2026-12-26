import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useStore } from '../context/StoreContext';
import type { Segment } from '../lib/types';

export function Inventory() {
  const { dict, state, formatRs } = useStore();
  const [segment, setSegment] = useState<Segment | 'ALL'>('ALL');

  const filtered = useMemo(() => {
    const list =
      segment === 'ALL'
        ? state.products
        : state.products.filter((p) => p.segment === segment);
    return [...list].sort((a, b) => a.segment.localeCompare(b.segment) || a.name.localeCompare(b.name));
  }, [state.products, segment]);

  const totalValue = filtered.reduce((a, p) => a + p.qtyOnHand * p.costPrice, 0);

  return (
    <div>
      <h2 className="page-title">{dict.inventory}</h2>
      <p className="page-sub">
        {dict.valuation}: <strong>{formatRs(totalValue)}</strong>
      </p>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem', margin: '1rem 0' }}>
        <button
          type="button"
          className={`btn ${segment === 'ALL' ? 'btn-primary' : 'btn-ghost'}`}
          onClick={() => setSegment('ALL')}
        >
          All
        </button>
        {(Object.keys(dict.segments) as Segment[]).map((s) => (
          <button
            key={s}
            type="button"
            className={`btn ${segment === s ? 'btn-primary' : 'btn-ghost'}`}
            onClick={() => setSegment(s)}
          >
            {dict.segments[s]}
          </button>
        ))}
      </div>

      <section className="panel">
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Item</th>
                <th>Segment</th>
                <th>{dict.onHand}</th>
                <th>{dict.cost}</th>
                <th>{dict.salePrice}</th>
                <th>{dict.valuation}</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((p) => {
                const low = p.qtyOnHand <= p.lowStockAt;
                return (
                  <tr key={p.id}>
                    <td>
                      <Link to={`/products/${p.id}`} style={{ fontWeight: 700, color: 'var(--brand)' }}>
                        {p.name}
                      </Link>
                      <div>
                        <small style={{ color: 'var(--muted)' }}>
                          {p.nameUr} · {p.sku}
                        </small>
                      </div>
                    </td>
                    <td>
                      <span className="chip">{dict.segments[p.segment]}</span>
                    </td>
                    <td>
                      {p.qtyOnHand} {p.unit}{' '}
                      {low && <span className="chip warn">{dict.lowStock}</span>}
                    </td>
                    <td>{formatRs(p.costPrice)}</td>
                    <td>{p.salePrice ? formatRs(p.salePrice) : '—'}</td>
                    <td>{formatRs(p.qtyOnHand * p.costPrice)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <section className="panel" style={{ marginTop: '1rem' }}>
        <h3>Stock movements</h3>
        {state.stockMoves.length === 0 ? (
          <p className="empty">{dict.empty}</p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>When</th>
                  <th>Item</th>
                  <th>Dir</th>
                  <th>{dict.qty}</th>
                  <th>Reason</th>
                </tr>
              </thead>
              <tbody>
                {state.stockMoves.slice(0, 20).map((m) => {
                  const p = state.products.find((x) => x.id === m.productId);
                  return (
                    <tr key={m.id}>
                      <td>{new Date(m.date).toLocaleString('en-PK')}</td>
                      <td>{p?.name}</td>
                      <td>
                        <span className={`chip ${m.direction === 'IN' ? 'good' : 'warn'}`}>
                          {m.direction}
                        </span>
                      </td>
                      <td>
                        {m.qty} {p?.unit}
                      </td>
                      <td>{m.reason}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
