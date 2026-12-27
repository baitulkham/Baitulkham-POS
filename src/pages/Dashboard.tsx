import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  Factory,
  Landmark,
  Receipt,
  ShoppingBag,
  ShoppingCart,
  Wallet,
} from 'lucide-react';
import { CollectPaymentModal } from '../components/dashboard/CollectPaymentModal';
import { ExpenseModal } from '../components/dashboard/ExpenseModal';
import { PayVendorModal } from '../components/dashboard/PayVendorModal';
import { ProductionModal } from '../components/dashboard/ProductionModal';
import { PurchaseModal } from '../components/dashboard/PurchaseModal';
import { SaleModal } from '../components/dashboard/SaleModal';
import { Toast } from '../components/Toast';
import { EmptyState, Money } from '../components/ui';
import { useStore } from '../context/StoreContext';
import { productLabel } from '../lib/labels';

type ActionKey = 'sale' | 'purchase' | 'collect' | 'pay' | 'expense' | 'production';

export function Dashboard() {
  const { dict, lang, metrics, formatRs, state, currentUser, can } = useStore();
  const isSalesman = Boolean(currentUser && !can('sales.view_all'));
  const cashDrawer = metrics.accountBalance;
  const maxSeg = Math.max(...metrics.bySegment.map((row) => row.value), 1);
  const maxDay = Math.max(...metrics.last7.map((row) => row.total), 1);
  const topReceivable = [...state.customers]
    .filter((customer) => customer.balance > 0)
    .sort((a, b) => b.balance - a.balance)[0];
  const [action, setAction] = useState<ActionKey | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [tone, setTone] = useState<'success' | 'warn' | 'error'>('success');

  const actions = useMemo(
    () =>
      [
        { key: 'sale' as const, icon: ShoppingBag, title: dict.newSale, shortcut: 'F1', primary: true, show: can('sales') },
        { key: 'purchase' as const, icon: ShoppingCart, title: dict.newPurchase, shortcut: 'F2', show: can('purchases') },
        { key: 'collect' as const, icon: Wallet, title: dict.collectPayment, shortcut: 'F3', show: can('customers') },
        { key: 'pay' as const, icon: Landmark, title: dict.payVendor, shortcut: 'F4', show: can('vendors') },
        { key: 'expense' as const, icon: Receipt, title: dict.newExpense, shortcut: 'F5', show: can('expenses') },
        { key: 'production' as const, icon: Factory, title: dict.runProduction, shortcut: 'F6', show: can('production') },
      ].filter((item) => item.show),
    [can, dict],
  );

  const notify = (message: string, nextTone: 'success' | 'warn' | 'error' = 'success') => {
    setTone(nextTone);
    setToast(message);
  };

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      if (action) return;
      const match = actions.find((item) => item.shortcut === event.key);
      if (!match) return;
      event.preventDefault();
      setAction(match.key);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [action, actions]);

  const recentSales = state.sales
    .filter((sale) => (isSalesman ? sale.soldByUserId === currentUser?.id : true))
    .slice(0, 5);
  const recentPurchases = state.purchases.slice(0, 5);

  const actionTiles = (
    <div className="dash-tiles">
      {actions.map((item) => {
        const Icon = item.icon;
        return (
          <button
            key={item.key}
            type="button"
            className={`dash-tile${item.primary ? ' primary' : ''}`}
            onClick={() => setAction(item.key)}
          >
            <Icon size={22} />
            <span>{item.title}</span>
          </button>
        );
      })}
    </div>
  );

  const modals = (
    <>
      <SaleModal open={action === 'sale'} onClose={() => setAction(null)} onToast={notify} />
      <PurchaseModal open={action === 'purchase'} onClose={() => setAction(null)} onToast={notify} />
      <CollectPaymentModal open={action === 'collect'} onClose={() => setAction(null)} onToast={notify} />
      <PayVendorModal open={action === 'pay'} onClose={() => setAction(null)} onToast={notify} />
      <ExpenseModal open={action === 'expense'} onClose={() => setAction(null)} onToast={notify} />
      <ProductionModal open={action === 'production'} onClose={() => setAction(null)} onToast={notify} />
      <Toast message={toast} tone={tone} onClose={() => setToast(null)} />
    </>
  );

  if (isSalesman) {
    return (
      <div className="dash-board">
        <section className="dash-hero-stitch">
          <p className="kicker">{dict.myTodaySales}</p>
          <h2>
            <Money value={formatRs(metrics.myTodaySales)} /> · {metrics.myTodayCount} {dict.billsToday}
          </h2>
        </section>
        {actionTiles}
        <section className="panel">
          <div className="panel-head">
            <h3>{dict.recentSales}</h3>
            <Link to="/sales">{dict.viewAll}</Link>
          </div>
          {recentSales.length === 0 ? (
            <EmptyState message={dict.empty} />
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>{dict.customer}</th>
                    <th>{dict.total}</th>
                    <th>{dict.status}</th>
                  </tr>
                </thead>
                <tbody>
                  {recentSales.map((sale) => (
                    <tr key={sale.id}>
                      <td>{sale.customerName}</td>
                      <td>
                        <Money value={formatRs(sale.total)} />
                      </td>
                      <td>
                        <span className={`chip ${sale.paid >= sale.total ? 'good' : 'warn'}`}>
                          {sale.paid >= sale.total ? dict.paid : dict.credit}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
        {modals}
      </div>
    );
  }

  return (
    <div className="dash-board">
      {metrics.lowStock.length > 0 || topReceivable ? (
        <div className="dash-alert">
          <AlertTriangle size={18} />
          <span>
            {metrics.lowStock.length > 0 ? `${metrics.lowStock.length} ${dict.lowStockItems}` : ''}
            {metrics.lowStock.length > 0 && topReceivable ? ' · ' : ''}
            {topReceivable
              ? `${topReceivable.name} ${dict.customerReceivable} ${formatRs(topReceivable.balance)}`
              : ''}
          </span>
        </div>
      ) : null}

      <section className="dash-hero-stitch">
        <p className="kicker">{dict.counterSummary}</p>
        <h2>
          {dict.todaySales} <Money value={formatRs(metrics.todaySales)} /> · {metrics.todaySalesCount}{' '}
          {dict.billsToday}
        </h2>
      </section>

      <div className="dash-kpis-5">
        <Link className="kpi-card good" to="/sales">
          <div className="label">{dict.cashCollected}</div>
          <div className="value">
            <Money value={formatRs(metrics.todayCash)} />
          </div>
        </Link>
        <Link className="kpi-card warn" to="/customers">
          <div className="label">{dict.creditToday}</div>
          <div className="value">
            <Money value={formatRs(metrics.todayCredit)} />
          </div>
        </Link>
        <Link className="kpi-card" to="/expenses">
          <div className="label">{dict.todayExpense}</div>
          <div className="value">
            <Money value={formatRs(metrics.todayExpense)} />
          </div>
        </Link>
        <div className="kpi-card good">
          <div className="label">{dict.profit}</div>
          <div className="value">
            <Money value={formatRs(metrics.todayProfit)} />
          </div>
        </div>
      </div>

      <div className="dash-money-row">
        <Link className="kpi-card good" to="/accounts">
          <div className="label">{dict.cashInDrawer}</div>
          <div className="value">
            <Money value={formatRs(cashDrawer)} />
          </div>
        </Link>
        <Link className="kpi-card warn" to="/customers">
          <div className="label">{dict.customerReceivable}</div>
          <div className="value">
            <Money value={formatRs(metrics.customerReceivable)} />
          </div>
        </Link>
        <Link className="kpi-card bad" to="/vendors">
          <div className="label">{dict.vendorPayable}</div>
          <div className="value">
            <Money value={formatRs(metrics.vendorPayable)} />
          </div>
        </Link>
        <Link className="kpi-card" to="/inventory">
          <div className="label">{dict.inventoryValue}</div>
          <div className="value">
            <Money value={formatRs(metrics.inventoryValue)} />
          </div>
        </Link>
      </div>

      <section className="panel">
        <div className="panel-head">
          <h3>{dict.last7Sales}</h3>
        </div>
        <div className="dash-bars">
          {metrics.last7.map((row) => (
            <div className="dash-bar-row" key={row.day}>
              <span>{row.day.slice(5)}</span>
              <div className="bar-track">
                <div className="bar-fill" style={{ width: `${(row.total / maxDay) * 100}%` }} />
              </div>
              <Money value={formatRs(row.total)} />
            </div>
          ))}
        </div>
      </section>

      <div className="dash-lists">
        <section className="panel">
          <div className="panel-head">
            <h3>{dict.topProducts}</h3>
          </div>
          {metrics.topProducts.length === 0 ? (
            <EmptyState message={dict.empty} />
          ) : (
            <ul className="plain-list">
              {metrics.topProducts.map((row) => (
                <li key={row.id}>
                  {productLabel(row, lang)} · {row.qty} · <Money value={formatRs(row.total)} />
                </li>
              ))}
            </ul>
          )}
        </section>
        <section className="panel">
          <div className="panel-head">
            <h3>{dict.todayPayMethods}</h3>
          </div>
          {metrics.paymentMethods.length === 0 ? (
            <EmptyState message={dict.empty} />
          ) : (
            <ul className="plain-list">
              {metrics.paymentMethods.map((row) => (
                <li key={row.id}>
                  {row.id === 'udhaar' ? dict.payUdhaar : productLabel(row, lang)} ·{' '}
                  <Money value={formatRs(row.total)} />
                </li>
              ))}
            </ul>
          )}
        </section>
        <section className="panel">
          <div className="panel-head">
            <h3>{dict.todayExpenseList}</h3>
            <Link to="/expenses">{dict.viewAll}</Link>
          </div>
          {metrics.todayExpenses.length === 0 ? (
            <EmptyState message={dict.empty} />
          ) : (
            <ul className="plain-list">
              {metrics.todayExpenses.map((row) => (
                <li key={row.id}>
                  {row.category} · <Money value={formatRs(row.amount)} />
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {actionTiles}

      <div className="dash-split">
        <section className="panel">
          <div className="panel-head">
            <h3>{dict.bySegment}</h3>
            <span className="page-sub">
              {metrics.bySegment.length} {dict.segmentsCount}
            </span>
          </div>
          <div className="dash-seg-list">
            {metrics.bySegment.map((row) => {
              const pct = metrics.inventoryValue ? Math.round((row.value / metrics.inventoryValue) * 100) : 0;
              return (
                <div className="dash-seg" key={row.segment}>
                  <div className="seg-meta">
                    <span>{dict.segments[row.segment]}</span>
                    <span>
                      <Money value={formatRs(row.value)} /> ({pct}%)
                    </span>
                  </div>
                  <div className="bar-track">
                    <div className="bar-fill" style={{ width: `${(row.value / maxSeg) * 100}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section className="panel">
          <div className="panel-head">
            <h3>{dict.lowStock}</h3>
            <span className="chip warn">
              {metrics.lowStock.length} {dict.alerts}
            </span>
          </div>
          {metrics.lowStock.length === 0 ? (
            <EmptyState message={dict.lowStockOk} />
          ) : (
            metrics.lowStock.slice(0, 6).map((product) => (
              <Link className="low-row" key={product.id} to={`/products/${product.id}`}>
                <span>
                  <strong>{productLabel(product, lang)}</strong>
                  <div className="page-sub">
                    {product.qtyOnHand} {product.unit}
                  </div>
                </span>
                <span className="chip warn">{dict.lowStock}</span>
              </Link>
            ))
          )}
        </section>
      </div>

      <div className="dash-split">
        <section className="panel">
          <div className="panel-head">
            <h3>{dict.recentSales}</h3>
            <Link to="/sales">{dict.viewAll}</Link>
          </div>
          {recentSales.length === 0 ? (
            <EmptyState message={dict.empty} />
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>{dict.customer}</th>
                    <th>{dict.total}</th>
                    <th>{dict.status}</th>
                  </tr>
                </thead>
                <tbody>
                  {recentSales.map((sale) => (
                    <tr key={sale.id}>
                      <td>{sale.customerName}</td>
                      <td>
                        <Money value={formatRs(sale.total)} />
                      </td>
                      <td>
                        <span className={`chip ${sale.paid >= sale.total ? 'good' : 'warn'}`}>
                          {sale.paid >= sale.total ? dict.paid : dict.credit}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="panel">
          <div className="panel-head">
            <h3>{dict.recentPurchases}</h3>
            <Link to="/purchases">{dict.viewAll}</Link>
          </div>
          {recentPurchases.length === 0 ? (
            <EmptyState message={dict.empty} />
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>{dict.vendor}</th>
                    <th>{dict.total}</th>
                  </tr>
                </thead>
                <tbody>
                  {recentPurchases.map((purchase) => (
                    <tr key={purchase.id}>
                      <td>{state.vendors.find((vendor) => vendor.id === purchase.vendorId)?.name}</td>
                      <td>
                        <Money value={formatRs(purchase.total)} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
      {modals}
    </div>
  );
}
