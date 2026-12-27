import { Link, useParams } from 'react-router-dom';
import { EmptyState, Money, PageHeader } from '../components/ui';
import { useStore } from '../context/StoreContext';
import { batchSourceLabel, productTypeLabel, stockDirLabel, stockReasonLabel } from '../lib/labels';

export function ProductDetail() {
  const { id } = useParams();
  const { dict, lang, state, formatRs } = useStore();
  const product = state.products.find((p) => p.id === id);
  const moves = state.stockMoves.filter((m) => m.productId === id);
  const batches = state.batches.filter((b) => b.productId === id);

  if (!product) {
    return (
      <div className="panel">
        <EmptyState message={dict.empty} />
        <Link to="/products" className="btn btn-ghost">
          {dict.back}
        </Link>
      </div>
    );
  }

  const valuation = product.qtyOnHand * product.costPrice;
  const inQty = moves.filter((m) => m.direction === 'IN').reduce((a, m) => a + m.qty, 0);
  const outQty = moves.filter((m) => m.direction === 'OUT').reduce((a, m) => a + m.qty, 0);

  return (
    <div>
      <p className="page-sub">
        <Link to="/products" style={{ color: 'var(--brand)', fontWeight: 600 }}>
          ← {dict.products}
        </Link>
      </p>
      <PageHeader
        title={lang === 'easy' && product.nameUr ? `${product.nameUr} / ${product.name}` : `${product.name} / ${product.nameUr}`}
        subtitle={
          <>
            <span className="chip">{product.sku}</span>{' '}
            <span className="chip">{dict.segments[product.segment]}</span>{' '}
            <span className="chip good">{productTypeLabel(product.type, dict)}</span>
          </>
        }
      />

      <div className="detail-meta">
        <div className="kpi-card">
          <div className="label">{dict.onHand}</div>
          <div className="value">
            {product.qtyOnHand} {product.unit}
          </div>
        </div>
        <div className="kpi-card gold">
          <div className="label">{dict.valuation}</div>
          <div className="value">
            <Money value={formatRs(valuation)} />
          </div>
        </div>
        <div className="kpi-card good">
          <div className="label">{dict.totalIn}</div>
          <div className="value">{inQty}</div>
        </div>
        <div className="kpi-card warn">
          <div className="label">{dict.totalOut}</div>
          <div className="value">{outQty}</div>
        </div>
      </div>

      <div className="grid-2">
        <section className="panel">
          <h3>{dict.productDetail}</h3>
          <table>
            <tbody>
              <tr>
                <th>{dict.segment}</th>
                <td>{dict.segments[product.segment]}</td>
              </tr>
              <tr>
                <th>{dict.type}</th>
                <td>{productTypeLabel(product.type, dict)}</td>
              </tr>
              <tr>
                <th>{dict.salePrice}</th>
                <td>{product.salePrice ? <Money value={formatRs(product.salePrice)} /> : '—'}</td>
              </tr>
              <tr>
                <th>{dict.wholesalePrice}</th>
                <td>{product.wholesalePrice ? <Money value={formatRs(product.wholesalePrice)} /> : '—'}</td>
              </tr>
              <tr>
                <th>{dict.barcode}</th>
                <td>{product.barcode || '—'}</td>
              </tr>
              <tr>
                <th>{dict.sizeLabel}</th>
                <td>{product.sizeLabel || '—'}</td>
              </tr>
              <tr>
                <th>{dict.parentFragrance}</th>
                <td>
                  {product.parentId
                    ? state.products.find((row) => row.id === product.parentId)?.name ?? product.parentId
                    : '—'}
                </td>
              </tr>
              <tr>
                <th>{dict.cost}</th>
                <td>
                  <Money value={formatRs(product.costPrice)} />
                </td>
              </tr>
              <tr>
                <th>{dict.lowAt}</th>
                <td>
                  {product.lowStockAt} {product.unit}
                </td>
              </tr>
            </tbody>
          </table>
        </section>

        <section className="panel">
          <h3>{dict.batches}</h3>
          {batches.length === 0 ? (
            <EmptyState message={dict.empty} />
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>{dict.date}</th>
                    <th>{dict.source}</th>
                    <th>{dict.qty}</th>
                    <th>{dict.cost}</th>
                  </tr>
                </thead>
                <tbody>
                  {batches.map((b) => (
                    <tr key={b.id}>
                      <td>{new Date(b.receivedAt).toLocaleString('en-PK')}</td>
                      <td>{state.vendors.find((v) => v.id === b.vendorId)?.name ?? batchSourceLabel(b.source, dict)}</td>
                      <td>
                        {b.qtyRemaining} / {b.qtyReceived}
                      </td>
                      <td>
                        <Money value={formatRs(b.unitCost)} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>

      <section className="panel" style={{ marginTop: '1rem' }}>
        <h3>{dict.stockMoves}</h3>
        {moves.length === 0 ? (
          <EmptyState message={dict.empty} />
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>{dict.when}</th>
                  <th>{dict.dir}</th>
                  <th>{dict.qty}</th>
                  <th>{dict.reason}</th>
                  <th>Ref</th>
                </tr>
              </thead>
              <tbody>
                {moves.map((m) => (
                  <tr key={m.id}>
                    <td>{new Date(m.date).toLocaleString('en-PK')}</td>
                    <td>
                      <span className={`chip ${m.direction === 'IN' ? 'good' : 'warn'}`}>
                        {stockDirLabel(m.direction, dict)}
                      </span>
                    </td>
                    <td>
                      {m.qty} {product.unit}
                    </td>
                    <td>{stockReasonLabel(m.reason, dict)}</td>
                    <td>
                      <small style={{ color: 'var(--muted)' }}>{m.refId}</small>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
