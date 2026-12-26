import { Link, useParams } from 'react-router-dom';
import { useStore } from '../context/StoreContext';

export function ProductDetail() {
  const { id } = useParams();
  const { dict, state, formatRs } = useStore();
  const product = state.products.find((p) => p.id === id);
  const moves = state.stockMoves.filter((m) => m.productId === id);

  if (!product) {
    return (
      <div className="panel">
        <p>{dict.empty}</p>
        <Link to="/products" className="btn btn-ghost">
          Back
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
      <h2 className="page-title">{product.name}</h2>
      <p className="page-sub">
        {product.nameUr} · {product.sku}
      </p>

      <div className="metrics metrics-3 metrics-gap">
        <div className="metric">
          <div className="label">{dict.onHand}</div>
          <div className="value">
            {product.qtyOnHand} {product.unit}
          </div>
        </div>
        <div className="metric accent">
          <div className="label">{dict.valuation}</div>
          <div className="value">{formatRs(valuation)}</div>
        </div>
        <div className="metric good">
          <div className="label">Total IN</div>
          <div className="value">{inQty}</div>
        </div>
        <div className="metric warn">
          <div className="label">Total OUT</div>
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
                <td>{product.type}</td>
              </tr>
              <tr>
                <th>{dict.salePrice}</th>
                <td>{product.salePrice ? formatRs(product.salePrice) : '—'}</td>
              </tr>
              <tr>
                <th>{dict.cost}</th>
                <td>{formatRs(product.costPrice)}</td>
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
          <h3>{dict.stockMoves}</h3>
          {moves.length === 0 ? (
            <p className="empty">{dict.empty}</p>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>When</th>
                    <th>Dir</th>
                    <th>{dict.qty}</th>
                    <th>Reason</th>
                    <th>Ref</th>
                  </tr>
                </thead>
                <tbody>
                  {moves.map((m) => (
                    <tr key={m.id}>
                      <td>{new Date(m.date).toLocaleString('en-PK')}</td>
                      <td>
                        <span className={`chip ${m.direction === 'IN' ? 'good' : 'warn'}`}>
                          {m.direction}
                        </span>
                      </td>
                      <td>
                        {m.qty} {product.unit}
                      </td>
                      <td>{m.reason}</td>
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
    </div>
  );
}
