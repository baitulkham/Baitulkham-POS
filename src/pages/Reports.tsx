import { useMemo, useState } from 'react';
import { BrandLogo } from '../components/BrandLogo';
import { useStore } from '../context/StoreContext';
import { buildCustomerLedger } from '../lib/ledger';

export function Reports() {
  const { dict, state, formatRs } = useStore();
  const [customerId, setCustomerId] = useState(
    () =>
      state.customers.find((c) => c.balance !== 0)?.id ??
      state.customers[0]?.id ??
      '',
  );

  const customer = state.customers.find((c) => c.id === customerId);

  const rows = useMemo(() => {
    if (!customer) return [];
    return buildCustomerLedger(customer, state.sales);
  }, [customer, state.sales]);

  const closing = rows.length ? rows[rows.length - 1].balance : customer?.balance ?? 0;
  const totalDebit = rows.reduce((a, r) => a + r.debit, 0);
  const totalCredit = rows.reduce((a, r) => a + r.credit, 0);

  return (
    <div>
      <h2 className="page-title">{dict.reports}</h2>
      <p className="page-sub">{dict.customerLedger}</p>

      <div className="panel form-grid" style={{ marginTop: '1rem' }}>
        <div className="field" style={{ maxWidth: 420 }}>
          <label>{dict.selectCustomer}</label>
          <select value={customerId} onChange={(e) => setCustomerId(e.target.value)}>
            {state.customers.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} · {formatRs(c.balance)}
              </option>
            ))}
          </select>
        </div>
        <div style={{ display: 'flex', gap: '0.55rem', flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-primary" onClick={() => window.print()}>
            {dict.printLedger}
          </button>
        </div>
      </div>

      <div className="ledger-sheet panel" id="customer-ledger-print">
        <div className="ledger-head">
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
              <strong>{dict.date}:</strong>{' '}
              {new Date().toLocaleDateString('en-PK')}
            </p>
          </div>
        </div>

        {!customer || (rows.length <= 1 && totalDebit === 0 && totalCredit === 0) ? (
          <p className="empty">{dict.ledgerEmpty}</p>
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
                    <td>{r.debit ? formatRs(r.debit) : '—'}</td>
                    <td>{r.credit ? formatRs(r.credit) : '—'}</td>
                    <td>
                      <strong>{formatRs(r.balance)}</strong>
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
                    <strong>{formatRs(totalDebit)}</strong>
                  </td>
                  <td>
                    <strong>{formatRs(totalCredit)}</strong>
                  </td>
                  <td>
                    <strong className={closing > 0 ? 'bal-due' : 'bal-ok'}>
                      {formatRs(closing)}
                    </strong>
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
