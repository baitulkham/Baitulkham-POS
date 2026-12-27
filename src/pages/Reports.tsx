import { useEffect, useMemo, useState } from 'react';
import { BrandLogo } from '../components/BrandLogo';
import { EmptyState, Field, Money, PageHeader, TableSkeleton } from '../components/ui';
import { useStore } from '../context/StoreContext';
import {
  fetchAccountLedger,
  fetchCustomerLedger,
  fetchOwnerReport,
  fetchVendorLedger,
} from '../lib/api';
import { productLabel, stockReasonLabel, txnLabel, txnNoteLabel } from '../lib/labels';
import { buildCustomerLedgerFromTxns, buildVendorLedgerFromTxns } from '../lib/ledger';
import type { OwnerReport, ReportNamedTotal, ShopTxn } from '../lib/types';

type ReportTab = 'summary' | 'sales' | 'money' | 'parties' | 'stock' | 'statements';

function shopToday() {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Karachi',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

function monthStart(day: string) {
  return `${day.slice(0, 8)}01`;
}

function cashMove(txn: ShopTxn) {
  const open = txn.accountOpeningBalance ?? 0;
  const close = txn.accountClosingBalance ?? open;
  return {
    cashIn: Math.max(0, close - open),
    cashOut: Math.max(0, open - close),
    closing: txn.accountClosingBalance,
  };
}

function NamedTable({
  rows,
  langName,
  money,
  dictQty,
  dictCount,
  empty,
}: {
  rows: ReportNamedTotal[];
  langName: (row: ReportNamedTotal) => string;
  money: (n: number) => string;
  dictQty: string;
  dictCount: string;
  empty: string;
}) {
  if (rows.length === 0) return <EmptyState message={empty} />;
  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            <th>{dictCount}</th>
            <th>{dictQty}</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id}>
              <td>{langName(row)}</td>
              <td>{row.qty ? row.qty : row.count}</td>
              <td>
                <Money value={money(row.total)} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function Reports() {
  const { dict, state, formatRs, lang } = useStore();
  const today = shopToday();
  const [from, setFrom] = useState(monthStart(today));
  const [to, setTo] = useState(today);
  const [tab, setTab] = useState<ReportTab>('summary');
  const [report, setReport] = useState<OwnerReport | null>(null);
  const [reportLoading, setReportLoading] = useState(true);
  const [reportError, setReportError] = useState('');

  const [customerId, setCustomerId] = useState(
    () => state.customers.find((c) => c.balance !== 0)?.id ?? state.customers[0]?.id ?? '',
  );
  const [vendorId, setVendorId] = useState(
    () => state.vendors.find((v) => v.balance !== 0)?.id ?? state.vendors[0]?.id ?? '',
  );
  const [accountId, setAccountId] = useState(
    () => state.accounts.find((a) => a.isDefault)?.id ?? state.accounts[0]?.id ?? '',
  );
  const [accountTxns, setAccountTxns] = useState<ShopTxn[]>([]);
  const [customerTxns, setCustomerTxns] = useState<ShopTxn[]>([]);
  const [vendorTxns, setVendorTxns] = useState<ShopTxn[]>([]);
  const [customerLoading, setCustomerLoading] = useState(false);
  const [vendorLoading, setVendorLoading] = useState(false);
  const [accountLoading, setAccountLoading] = useState(false);

  const customer = state.customers.find((c) => c.id === customerId);
  const vendor = state.vendors.find((v) => v.id === vendorId);
  const account = state.accounts.find((a) => a.id === accountId);
  const rows = useMemo(() => buildCustomerLedgerFromTxns(customerTxns, dict), [customerTxns, dict]);
  const vendorRows = useMemo(() => buildVendorLedgerFromTxns(vendorTxns, dict), [vendorTxns, dict]);

  const nameOf = (row: { name: string; nameUr: string }) => productLabel(row, lang, row.name);
  const methodName = (row: ReportNamedTotal) => {
    if (row.id === 'udhaar') return dict.payUdhaar;
    const cat = dict.segments[row.id as keyof typeof dict.segments];
    if (cat && row.id === row.name) return cat;
    return nameOf(row);
  };

  useEffect(() => {
    setReportLoading(true);
    setReportError('');
    void fetchOwnerReport(from, to)
      .then((data) => setReport(data))
      .catch((err: unknown) => {
        setReport(null);
        setReportError(err instanceof Error ? err.message : dict.noReportRows);
      })
      .finally(() => setReportLoading(false));
  }, [from, to, dict.noReportRows]);

  useEffect(() => {
    if (!customerId) {
      setCustomerTxns([]);
      return;
    }
    setCustomerLoading(true);
    void fetchCustomerLedger(customerId)
      .then((data) => setCustomerTxns(data.transactions))
      .catch(() => setCustomerTxns([]))
      .finally(() => setCustomerLoading(false));
  }, [customerId, state.customers, state.sales]);

  useEffect(() => {
    if (!vendorId) {
      setVendorTxns([]);
      return;
    }
    setVendorLoading(true);
    void fetchVendorLedger(vendorId)
      .then((data) => setVendorTxns(data.transactions))
      .catch(() => setVendorTxns([]))
      .finally(() => setVendorLoading(false));
  }, [vendorId, state.vendors, state.purchases]);

  useEffect(() => {
    if (!accountId) {
      setAccountTxns([]);
      return;
    }
    setAccountLoading(true);
    void fetchAccountLedger(accountId)
      .then((data) => setAccountTxns(data.transactions))
      .catch(() => setAccountTxns([]))
      .finally(() => setAccountLoading(false));
  }, [accountId, state.accounts]);

  const closing = rows.length ? rows[rows.length - 1].balance : customer?.balance ?? 0;
  const totalDebit = rows.reduce((a, r) => a + r.debit, 0);
  const totalCredit = rows.reduce((a, r) => a + r.credit, 0);
  const vendorClosing = vendorRows.length ? vendorRows[vendorRows.length - 1].balance : vendor?.balance ?? 0;
  const vendorDebit = vendorRows.reduce((a, r) => a + r.debit, 0);
  const vendorCredit = vendorRows.reduce((a, r) => a + r.credit, 0);
  const cashInTotal = accountTxns.reduce((a, txn) => a + cashMove(txn).cashIn, 0);
  const cashOutTotal = accountTxns.reduce((a, txn) => a + cashMove(txn).cashOut, 0);

  const tabs: { id: ReportTab; label: string }[] = [
    { id: 'summary', label: dict.reportSummary },
    { id: 'sales', label: dict.reportSales },
    { id: 'money', label: dict.reportMoney },
    { id: 'parties', label: dict.reportParties },
    { id: 'stock', label: dict.reportStock },
    { id: 'statements', label: dict.reportStatements },
  ];

  return (
    <div>
      <PageHeader
        title={dict.reports}
        subtitle={dict.reportsSub}
        actions={
          <button type="button" className="btn btn-primary" onClick={() => window.print()}>
            {dict.printLedger}
          </button>
        }
      />

      <div className="panel report-filters">
        <Field label={dict.fromDate}>
          <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
        </Field>
        <Field label={dict.toDate}>
          <input type="date" value={to} onChange={(e) => setTo(e.target.value)} />
        </Field>
        <div className="report-filter-actions">
          <button
            type="button"
            className="btn"
            onClick={() => {
              setFrom(today);
              setTo(today);
            }}
          >
            {dict.todayChip}
          </button>
          <button
            type="button"
            className="btn"
            onClick={() => {
              setFrom(monthStart(today));
              setTo(today);
            }}
          >
            {dict.thisMonth}
          </button>
        </div>
      </div>

      <div className="tabs">
        {tabs.map((item) => (
          <button
            key={item.id}
            type="button"
            className={tab === item.id ? 'active' : ''}
            onClick={() => setTab(item.id)}
          >
            {item.label}
          </button>
        ))}
      </div>

      {tab !== 'statements' ? (
        reportLoading ? (
          <TableSkeleton />
        ) : reportError ? (
          <EmptyState message={reportError} />
        ) : !report ? (
          <EmptyState message={dict.noReportRows} />
        ) : (
          <div className="report-stack" id="owner-report-print">
            {tab === 'summary' ? (
              <div className="metrics report-kpis">
                <div className="metric">
                  <span>{dict.todaySales}</span>
                  <strong>
                    <Money value={formatRs(report.summary.salesTotal)} />
                  </strong>
                  <small>
                    {report.summary.salesCount} {dict.bills}
                  </small>
                </div>
                <div className="metric">
                  <span>{dict.profit}</span>
                  <strong>
                    <Money value={formatRs(report.summary.profit)} />
                  </strong>
                </div>
                <div className="metric">
                  <span>{dict.cogs}</span>
                  <strong>
                    <Money value={formatRs(report.summary.cogs)} />
                  </strong>
                </div>
                <div className="metric">
                  <span>{dict.expenseReport}</span>
                  <strong>
                    <Money value={formatRs(report.summary.expenses)} />
                  </strong>
                </div>
                <div className="metric">
                  <span>{dict.customerReceivable}</span>
                  <strong>
                    <Money value={formatRs(report.summary.receivables)} />
                  </strong>
                </div>
                <div className="metric">
                  <span>{dict.vendorPayable}</span>
                  <strong>
                    <Money value={formatRs(report.summary.payables)} />
                  </strong>
                </div>
                <div className="metric">
                  <span>{dict.stockValuation}</span>
                  <strong>
                    <Money value={formatRs(report.summary.stockValue)} />
                  </strong>
                </div>
              </div>
            ) : null}

            {tab === 'sales' ? (
              <>
                <section className="panel">
                  <h3>{dict.dailySales}</h3>
                  {report.sales.byDay.length === 0 ? (
                    <EmptyState message={dict.noReportRows} />
                  ) : (
                    <div className="table-wrap">
                      <table>
                        <thead>
                          <tr>
                            <th>{dict.date}</th>
                            <th>{dict.bills}</th>
                            <th>{dict.total}</th>
                          </tr>
                        </thead>
                        <tbody>
                          {report.sales.byDay.map((row) => (
                            <tr key={row.day}>
                              <td>{row.day}</td>
                              <td>{row.count}</td>
                              <td>
                                <Money value={formatRs(row.total)} />
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </section>
                <section className="panel">
                  <h3>{dict.monthlySales}</h3>
                  {report.sales.byMonth.length === 0 ? (
                    <EmptyState message={dict.noReportRows} />
                  ) : (
                    <div className="table-wrap">
                      <table>
                        <thead>
                          <tr>
                            <th>{dict.date}</th>
                            <th>{dict.bills}</th>
                            <th>{dict.total}</th>
                          </tr>
                        </thead>
                        <tbody>
                          {report.sales.byMonth.map((row) => (
                            <tr key={row.month}>
                              <td>{row.month}</td>
                              <td>{row.count}</td>
                              <td>
                                <Money value={formatRs(row.total)} />
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </section>
                <div className="report-grid">
                  <section className="panel">
                    <h3>{dict.salesByEmployee}</h3>
                    <NamedTable
                      rows={report.sales.byEmployee}
                      langName={nameOf}
                      money={formatRs}
                      dictQty={dict.bills}
                      dictCount={dict.salesByEmployee}
                      empty={dict.noReportRows}
                    />
                  </section>
                  <section className="panel">
                    <h3>{dict.salesByCustomer}</h3>
                    <NamedTable
                      rows={report.sales.byCustomer}
                      langName={nameOf}
                      money={formatRs}
                      dictQty={dict.bills}
                      dictCount={dict.customer}
                      empty={dict.noReportRows}
                    />
                  </section>
                  <section className="panel">
                    <h3>{dict.customerProfit}</h3>
                    <NamedTable
                      rows={report.sales.byCustomerProfit ?? []}
                      langName={nameOf}
                      money={formatRs}
                      dictQty={dict.bills}
                      dictCount={dict.customer}
                      empty={dict.noReportRows}
                    />
                  </section>
                  <section className="panel">
                    <h3>{dict.salesByProduct}</h3>
                    <NamedTable
                      rows={report.sales.byProduct}
                      langName={nameOf}
                      money={formatRs}
                      dictQty={dict.qty}
                      dictCount={dict.name}
                      empty={dict.noReportRows}
                    />
                  </section>
                  <section className="panel">
                    <h3>{dict.salesByCategory}</h3>
                    <NamedTable
                      rows={report.sales.byCategory}
                      langName={methodName}
                      money={formatRs}
                      dictQty={dict.qty}
                      dictCount={dict.segment}
                      empty={dict.noReportRows}
                    />
                  </section>
                </div>
              </>
            ) : null}

            {tab === 'money' ? (
              <>
                <section className="panel">
                  <h3>{dict.paymentMethodTotals}</h3>
                  <NamedTable
                    rows={report.sales.byMethod}
                    langName={methodName}
                    money={formatRs}
                    dictQty={dict.bills}
                    dictCount={dict.paymentMethods}
                    empty={dict.noReportRows}
                  />
                </section>
                <section className="panel">
                  <h3>{dict.expenseReport}</h3>
                  {report.expenses.length === 0 ? (
                    <EmptyState message={dict.noReportRows} />
                  ) : (
                    <div className="table-wrap">
                      <table>
                        <thead>
                          <tr>
                            <th>{dict.date}</th>
                            <th>{dict.category}</th>
                            <th>{dict.note}</th>
                            <th>{dict.amount}</th>
                          </tr>
                        </thead>
                        <tbody>
                          {report.expenses.map((row) => (
                            <tr key={row.id}>
                              <td>{new Date(row.date).toLocaleDateString('en-PK')}</td>
                              <td>{row.category}</td>
                              <td>{row.note || '—'}</td>
                              <td>
                                <Money value={formatRs(row.amount)} />
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </section>
              </>
            ) : null}

            {tab === 'parties' ? (
              <>
                <section className="panel">
                  <h3>{dict.customerOutstanding}</h3>
                  {report.customers.length === 0 ? (
                    <EmptyState message={dict.noReportRows} />
                  ) : (
                    <div className="table-wrap">
                      <table>
                        <thead>
                          <tr>
                            <th>{dict.customer}</th>
                            <th>{dict.aging0to7}</th>
                            <th>{dict.aging8to30}</th>
                            <th>{dict.aging30plus}</th>
                            <th>{dict.currentBalance}</th>
                          </tr>
                        </thead>
                        <tbody>
                          {report.customers.map((row) => (
                            <tr key={row.id}>
                              <td>{row.name}</td>
                              <td>
                                <Money value={formatRs(row.aging.d0to7)} />
                              </td>
                              <td>
                                <Money value={formatRs(row.aging.d8to30)} />
                              </td>
                              <td>
                                <Money value={formatRs(row.aging.d30plus)} />
                              </td>
                              <td>
                                <strong>
                                  <Money value={formatRs(row.balance)} />
                                </strong>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </section>
                <section className="panel">
                  <h3>{dict.supplierOutstanding}</h3>
                  {report.vendors.length === 0 ? (
                    <EmptyState message={dict.noReportRows} />
                  ) : (
                    <div className="table-wrap">
                      <table>
                        <thead>
                          <tr>
                            <th>{dict.vendor}</th>
                            <th>{dict.aging0to7}</th>
                            <th>{dict.aging8to30}</th>
                            <th>{dict.aging30plus}</th>
                            <th>{dict.currentBalance}</th>
                          </tr>
                        </thead>
                        <tbody>
                          {report.vendors.map((row) => (
                            <tr key={row.id}>
                              <td>{row.name}</td>
                              <td>
                                <Money value={formatRs(row.aging.d0to7)} />
                              </td>
                              <td>
                                <Money value={formatRs(row.aging.d8to30)} />
                              </td>
                              <td>
                                <Money value={formatRs(row.aging.d30plus)} />
                              </td>
                              <td>
                                <strong>
                                  <Money value={formatRs(row.balance)} />
                                </strong>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </section>
              </>
            ) : null}

            {tab === 'stock' ? (
              <>
                <section className="panel">
                  <h3>{dict.stockCurrent}</h3>
                  <div className="table-wrap">
                    <table>
                      <thead>
                        <tr>
                          <th>{dict.name}</th>
                          <th>{dict.qty}</th>
                          <th>{dict.stockValuation}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {report.stock.current.map((row) => (
                          <tr key={row.id}>
                            <td>{nameOf(row)}</td>
                            <td>
                              {row.qtyOnHand} {row.unit}
                            </td>
                            <td>
                              <Money value={formatRs(row.value)} />
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>
                <div className="report-grid">
                  <section className="panel">
                    <h3>{dict.lowStock}</h3>
                    {report.stock.low.length === 0 ? (
                      <EmptyState message={dict.lowStockOk} />
                    ) : (
                      <div className="table-wrap">
                        <table>
                          <thead>
                            <tr>
                              <th>{dict.name}</th>
                              <th>{dict.qty}</th>
                            </tr>
                          </thead>
                          <tbody>
                            {report.stock.low.map((row) => (
                              <tr key={row.id}>
                                <td>{nameOf(row)}</td>
                                <td>{row.qtyOnHand}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </section>
                  <section className="panel">
                    <h3>{dict.fastItems}</h3>
                    {report.stock.fast.length === 0 ? (
                      <EmptyState message={dict.noReportRows} />
                    ) : (
                      <ul className="plain-list">
                        {report.stock.fast.map((row) => (
                          <li key={row.id}>
                            {nameOf(row)} · {row.qty} · <Money value={formatRs(row.total)} />
                          </li>
                        ))}
                      </ul>
                    )}
                  </section>
                  <section className="panel">
                    <h3>{dict.slowItems}</h3>
                    {report.stock.slow.length === 0 ? (
                      <EmptyState message={dict.noReportRows} />
                    ) : (
                      <ul className="plain-list">
                        {report.stock.slow.map((row) => (
                          <li key={row.id}>
                            {nameOf(row)} · {row.qtyOnHand}
                          </li>
                        ))}
                      </ul>
                    )}
                  </section>
                </div>
                <section className="panel">
                  <h3>{dict.stockMoves}</h3>
                  {report.stock.movement.length === 0 ? (
                    <EmptyState message={dict.noReportRows} />
                  ) : (
                    <div className="table-wrap">
                      <table>
                        <thead>
                          <tr>
                            <th>{dict.date}</th>
                            <th>{dict.name}</th>
                            <th>{dict.type}</th>
                            <th>{dict.qty}</th>
                          </tr>
                        </thead>
                        <tbody>
                          {report.stock.movement.map((row) => (
                            <tr key={row.id}>
                              <td>{new Date(row.date).toLocaleString('en-PK')}</td>
                              <td>{nameOf(row)}</td>
                              <td>
                                {row.direction} · {stockReasonLabel(row.reason, dict)}
                              </td>
                              <td>{row.qty}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </section>
              </>
            ) : null}
          </div>
        )
      ) : null}

      {tab === 'statements' ? (
        <div className="reports-grid">
          <div>
            <div className="panel form-grid">
              <Field label={dict.selectCustomer}>
                <select value={customerId} onChange={(e) => setCustomerId(e.target.value)}>
                  {state.customers.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} · {formatRs(c.balance)}
                    </option>
                  ))}
                </select>
              </Field>
            </div>

            <div className="ledger-sheet paper-sheet" id="customer-ledger-print">
              <div className="paper-head">
                <BrandLogo />
                <div className="ledger-meta">
                  <h3>{dict.customerLedger}</h3>
                  {customer ? (
                    <>
                      <p>
                        <strong>{dict.customer}:</strong> {customer.name}
                      </p>
                      <p>
                        <strong>{dict.phone}:</strong> {customer.phone}
                      </p>
                    </>
                  ) : null}
                  <p>
                    <strong>{dict.date}:</strong> {new Date().toLocaleDateString('en-PK')}
                  </p>
                </div>
              </div>

              {customerLoading ? (
                <TableSkeleton />
              ) : !customer || rows.length === 0 ? (
                <EmptyState message={dict.ledgerEmpty} />
              ) : (
                <div className="table-wrap">
                  <table className="ledger-table">
                    <thead>
                      <tr>
                        <th>{dict.date}</th>
                        <th>{dict.particulars}</th>
                        <th>{dict.debit}</th>
                        <th>{dict.creditAmt}</th>
                        <th>{dict.runningBalance}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {rows.map((r) => (
                        <tr key={r.id}>
                          <td>{new Date(r.date).toLocaleDateString('en-PK')}</td>
                          <td>{r.description}</td>
                          <td>{r.debit ? <Money value={formatRs(r.debit)} /> : '—'}</td>
                          <td>{r.credit ? <Money value={formatRs(r.credit)} /> : '—'}</td>
                          <td>
                            <strong>
                              <Money value={formatRs(r.balance)} />
                            </strong>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot>
                      <tr>
                        <td colSpan={2}>
                          <strong>{dict.closingBalance}</strong>
                        </td>
                        <td>
                          <strong>
                            <Money value={formatRs(totalDebit)} />
                          </strong>
                        </td>
                        <td>
                          <strong>
                            <Money value={formatRs(totalCredit)} />
                          </strong>
                        </td>
                        <td>
                          <strong className={closing > 0 ? 'bal-due' : 'bal-ok'}>
                            <Money value={formatRs(closing)} />
                          </strong>
                        </td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              )}
            </div>
          </div>

          <div>
            <div className="panel form-grid">
              <Field label={dict.selectVendor}>
                <select value={vendorId} onChange={(e) => setVendorId(e.target.value)}>
                  {state.vendors.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.name} · {formatRs(v.balance)}
                    </option>
                  ))}
                </select>
              </Field>
            </div>

            <div className="ledger-sheet paper-sheet" id="vendor-ledger-print">
              <div className="paper-head">
                <BrandLogo />
                <div className="ledger-meta">
                  <h3>{dict.vendorLedger}</h3>
                  {vendor ? (
                    <>
                      <p>
                        <strong>{dict.vendor}:</strong> {vendor.name}
                      </p>
                      <p>
                        <strong>{dict.phone}:</strong> {vendor.phone}
                      </p>
                    </>
                  ) : null}
                  <p>
                    <strong>{dict.date}:</strong> {new Date().toLocaleDateString('en-PK')}
                  </p>
                </div>
              </div>

              {vendorLoading ? (
                <TableSkeleton />
              ) : !vendor || vendorRows.length === 0 ? (
                <EmptyState message={dict.vendorLedgerEmpty} />
              ) : (
                <div className="table-wrap">
                  <table className="ledger-table">
                    <thead>
                      <tr>
                        <th>{dict.date}</th>
                        <th>{dict.particulars}</th>
                        <th>{dict.debitVendor}</th>
                        <th>{dict.creditVendor}</th>
                        <th>{dict.runningBalance}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {vendorRows.map((r) => (
                        <tr key={r.id}>
                          <td>{new Date(r.date).toLocaleDateString('en-PK')}</td>
                          <td>{r.description}</td>
                          <td>{r.debit ? <Money value={formatRs(r.debit)} /> : '—'}</td>
                          <td>{r.credit ? <Money value={formatRs(r.credit)} /> : '—'}</td>
                          <td>
                            <strong>
                              <Money value={formatRs(r.balance)} />
                            </strong>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot>
                      <tr>
                        <td colSpan={2}>
                          <strong>{dict.closingBalance}</strong>
                        </td>
                        <td>
                          <strong>
                            <Money value={formatRs(vendorDebit)} />
                          </strong>
                        </td>
                        <td>
                          <strong>
                            <Money value={formatRs(vendorCredit)} />
                          </strong>
                        </td>
                        <td>
                          <strong className={vendorClosing > 0 ? 'bal-due' : 'bal-ok'}>
                            <Money value={formatRs(vendorClosing)} />
                          </strong>
                        </td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              )}
            </div>
          </div>

          <div>
            <div className="panel form-grid">
              <Field label={dict.selectAccount}>
                <select value={accountId} onChange={(e) => setAccountId(e.target.value)}>
                  {state.accounts.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name} · {formatRs(a.balance)}
                    </option>
                  ))}
                </select>
              </Field>
            </div>

            <div className="ledger-sheet paper-sheet" id="account-ledger-print">
              <div className="paper-head">
                <BrandLogo />
                <div className="ledger-meta">
                  <h3>{dict.accountLedger}</h3>
                  {account ? (
                    <p>
                      <strong>{dict.accounts}:</strong> {account.name} ·{' '}
                      <Money value={formatRs(account.balance)} />
                    </p>
                  ) : null}
                  <p>
                    <strong>{dict.date}:</strong> {new Date().toLocaleDateString('en-PK')}
                  </p>
                </div>
              </div>

              {accountLoading ? (
                <TableSkeleton />
              ) : accountTxns.length === 0 ? (
                <EmptyState message={dict.accountLedgerEmpty} />
              ) : (
                <div className="table-wrap">
                  <table className="ledger-table">
                    <thead>
                      <tr>
                        <th>{dict.date}</th>
                        <th>{dict.type}</th>
                        <th>{dict.particulars}</th>
                        <th>{dict.cashIn}</th>
                        <th>{dict.cashOut}</th>
                        <th>{dict.closingBalance}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {accountTxns.map((txn) => {
                        const move = cashMove(txn);
                        return (
                          <tr key={txn.id}>
                            <td>{new Date(txn.date).toLocaleDateString('en-PK')}</td>
                            <td>{txnLabel(txn.type, dict)}</td>
                            <td>{txnNoteLabel(txn.note, txn.type, dict) || '—'}</td>
                            <td>{move.cashIn ? <Money value={formatRs(move.cashIn)} /> : '—'}</td>
                            <td>{move.cashOut ? <Money value={formatRs(move.cashOut)} /> : '—'}</td>
                            <td>
                              <strong>
                                {move.closing == null ? '—' : <Money value={formatRs(move.closing)} />}
                              </strong>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                    <tfoot>
                      <tr>
                        <td colSpan={3}>
                          <strong>{dict.closingBalance}</strong>
                        </td>
                        <td>
                          <strong>
                            <Money value={formatRs(cashInTotal)} />
                          </strong>
                        </td>
                        <td>
                          <strong>
                            <Money value={formatRs(cashOutTotal)} />
                          </strong>
                        </td>
                        <td>
                          <strong>{account ? <Money value={formatRs(account.balance)} /> : '—'}</strong>
                        </td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              )}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
