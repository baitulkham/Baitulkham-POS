import { Link } from 'react-router-dom';
import { BrandLogo } from '../components/BrandLogo';
import { useStore } from '../context/StoreContext';
import { isSameDay } from '../lib/db';
import { roleLabel } from '../lib/roles';

export function Dashboard() {
  const { dict, lang, metrics, formatRs, state, currentUser, can } = useStore();
  const isSalesman = currentUser?.role === 'salesman';
  const maxSeg = Math.max(...metrics.bySegment.map((s) => s.value), 1);

  const todaySalesList = state.sales
    .filter((s) => isSameDay(s.date))
    .filter((s) => (isSalesman ? s.soldByUserId === currentUser?.id : true));

  const todayPurchases = state.purchases.filter((p) => isSameDay(p.date)).slice(0, 6);

  return (
    <div>
      <section className="dash-hero">
        <div>
          <p className="dash-kicker">
            {dict.welcomeBack}
            {currentUser ? ` · ${currentUser.name}` : ''}
          </p>
          <div style={{ marginTop: '0.45rem' }}>
            <BrandLogo light />
          </div>
          <p className="dash-hero-sub">
            {currentUser
              ? roleLabel(currentUser.role, lang === 'easy')
              : dict.dashboard}
            {isSalesman
              ? ` — ${dict.myTodaySales}`
              : ` — ${dict.todaySales}`}
          </p>
        </div>
        <div className="dash-hero-stat">
          <div className="label">{isSalesman ? dict.myTodaySales : dict.todaySales}</div>
          <div className="value">
            {formatRs(isSalesman ? metrics.myTodaySales : metrics.todaySales)}
          </div>
          <div className="meta">
            {isSalesman ? metrics.myTodayCount : metrics.todaySalesCount} {dict.billsToday}
          </div>
        </div>
      </section>

      {isSalesman ? (
        <div className="metrics metrics-3 metrics-gap">
          <div className="metric good">
            <div className="label">{dict.myTodaySales}</div>
            <div className="value">{formatRs(metrics.myTodaySales)}</div>
          </div>
          <div className="metric">
            <div className="label">{dict.billsToday}</div>
            <div className="value">{metrics.myTodayCount}</div>
          </div>
          <div className="metric accent">
            <div className="label">{dict.quickActions}</div>
            <div className="value value-sm">
              <Link to="/sales" style={{ color: 'var(--brand)' }}>
                {dict.newSale}
              </Link>
            </div>
          </div>
        </div>
      ) : (
        <div className="metrics metrics-gap">
          <div className="metric good">
            <div className="label">{dict.todaySales}</div>
            <div className="value">{formatRs(metrics.todaySales)}</div>
          </div>
          <div className="metric">
            <div className="label">{dict.cashToday}</div>
            <div className="value">{formatRs(metrics.todayCash)}</div>
          </div>
          <div className="metric warn">
            <div className="label">{dict.creditToday}</div>
            <div className="value">{formatRs(metrics.todayCredit)}</div>
          </div>
          <div className="metric warn">
            <div className="label">{dict.todayExpense}</div>
            <div className="value">{formatRs(metrics.todayExpense)}</div>
          </div>
          <div className="metric accent">
            <div className="label">{dict.inventoryValue}</div>
            <div className="value">{formatRs(metrics.inventoryValue)}</div>
          </div>
        </div>
      )}

      {!isSalesman ? (
        <div className="metrics metrics-3">
          <div className="metric">
            <div className="label">{dict.vendorPayable}</div>
            <div className="value">{formatRs(metrics.vendorPayable)}</div>
          </div>
          <div className="metric">
            <div className="label">{dict.customerReceivable}</div>
            <div className="value">{formatRs(metrics.customerReceivable)}</div>
          </div>
          <div className="metric good">
            <div className="label">{dict.profitHint}</div>
            <div className="value">{formatRs(metrics.todayGrossHint)}</div>
          </div>
        </div>
      ) : null}

      <div className="panel" style={{ marginBottom: '1rem' }}>
        <h3>{dict.quickActions}</h3>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.55rem' }}>
          {can('sales') ? (
            <Link className="btn btn-primary" to="/sales">
              {dict.newSale}
            </Link>
          ) : null}
          {can('purchases') ? (
            <Link className="btn btn-ghost" to="/purchases">
              {dict.newPurchase}
            </Link>
          ) : null}
          {can('production') ? (
            <Link className="btn btn-ghost" to="/production">
              {dict.runProduction}
            </Link>
          ) : null}
          {can('recipes') ? (
            <Link className="btn btn-ghost" to="/recipes">
              {dict.recipes}
            </Link>
          ) : null}
          {can('expenses') ? (
            <Link className="btn btn-ghost" to="/expenses">
              {dict.newExpense}
            </Link>
          ) : null}
          {can('products') ? (
            <Link className="btn btn-ghost" to="/products">
              {dict.products}
            </Link>
          ) : null}
          {can('reports') ? (
            <Link className="btn btn-ghost" to="/reports">
              {dict.customerLedger}
            </Link>
          ) : null}
          {can('users') ? (
            <Link className="btn btn-ghost" to="/users">
              {dict.users}
            </Link>
          ) : null}
        </div>
      </div>

      {!isSalesman ? (
        <div className="grid-2">
          <section className="panel">
            <h3>{dict.bySegment}</h3>
            <div className="segment-bars">
              {metrics.bySegment.map((s) => (
                <div className="seg-row" key={s.segment}>
                  <div className="name">{dict.segments[s.segment]}</div>
                  <div className="bar-track">
                    <div
                      className="bar-fill"
                      style={{ width: `${(s.value / maxSeg) * 100}%` }}
                    />
                  </div>
                  <div className="amt">{formatRs(s.value)}</div>
                </div>
              ))}
            </div>
          </section>

          <section className="panel">
            <h3>{dict.lowStock}</h3>
            {metrics.lowStock.length === 0 ? (
              <p className="empty">OK — sab theek</p>
            ) : (
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Item</th>
                      <th>{dict.onHand}</th>
                      <th></th>
                    </tr>
                  </thead>
                  <tbody>
                    {metrics.lowStock.map((p) => (
                      <tr key={p.id}>
                        <td>
                          <Link to={`/products/${p.id}`} style={{ fontWeight: 600, color: 'var(--brand)' }}>
                            {p.name}
                          </Link>
                          <div>
                            <small style={{ color: 'var(--muted)' }}>{p.nameUr}</small>
                          </div>
                        </td>
                        <td>
                          {p.qtyOnHand} {p.unit}
                        </td>
                        <td>
                          <span className="chip warn">Low</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      ) : null}

      <div className="grid-2" style={{ marginTop: '1rem' }}>
        <section className="panel">
          <h3>{isSalesman ? dict.myTodaySales : dict.recentSales}</h3>
          {todaySalesList.length === 0 ? (
            <p className="empty">{dict.empty}</p>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>{dict.customer}</th>
                  <th>{dict.total}</th>
                  <th>{dict.paidNow}</th>
                  {!isSalesman ? <th>By</th> : null}
                </tr>
              </thead>
              <tbody>
                {todaySalesList.slice(0, 8).map((s) => {
                  const seller = state.users.find((u) => u.id === s.soldByUserId);
                  return (
                    <tr key={s.id}>
                      <td>{s.customerName}</td>
                      <td>{formatRs(s.total)}</td>
                      <td>{formatRs(s.paid)}</td>
                      {!isSalesman ? <td>{seller?.name ?? '—'}</td> : null}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </section>

        {!isSalesman ? (
          <section className="panel">
            <h3>{dict.recentPurchases}</h3>
            {todayPurchases.length === 0 ? (
              <p className="empty">{dict.empty}</p>
            ) : (
              <table>
                <thead>
                  <tr>
                    <th>{dict.vendor}</th>
                    <th>{dict.total}</th>
                    <th>{dict.credit}</th>
                  </tr>
                </thead>
                <tbody>
                  {todayPurchases.map((p) => {
                    const vendor = state.vendors.find((v) => v.id === p.vendorId);
                    return (
                      <tr key={p.id}>
                        <td>{vendor?.name ?? p.vendorId}</td>
                        <td>{formatRs(p.total)}</td>
                        <td>{formatRs(Math.max(0, p.total - p.paid))}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </section>
        ) : (
          <section className="panel">
            <h3>{dict.tipSale}</h3>
            <p className="page-sub">
              Salesman sirf sale + customers dekh sakta hai. Owner Users page se manager access de
              sakta hai.
            </p>
            <Link className="btn btn-primary" to="/sales" style={{ marginTop: '0.75rem' }}>
              {dict.newSale}
            </Link>
          </section>
        )}
      </div>
    </div>
  );
}
