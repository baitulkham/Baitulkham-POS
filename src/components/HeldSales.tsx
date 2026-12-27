import { EmptyState, Money } from './ui';
import { useStore } from '../context/StoreContext';
import type { SaleHold } from '../lib/types';

export function HeldSales({
  holds,
  busy,
  onResume,
  onDiscard,
}: {
  holds: SaleHold[];
  busy?: boolean;
  onResume: (hold: SaleHold) => void;
  onDiscard: (hold: SaleHold) => void;
}) {
  const { dict, formatRs } = useStore();
  return (
    <section className="panel held-sales">
      <div className="panel-head">
        <h3>{dict.heldBills}</h3>
        <span className="chip">{holds.length}</span>
      </div>
      {holds.length === 0 ? (
        <EmptyState message={dict.emptyHolds} />
      ) : (
        <div className="held-list">
          {holds.map((hold) => {
            const total = Math.max(
              0,
              hold.lines.reduce(
                (sum, line) => sum + Math.round(line.qty * line.unitPrice) - (line.discount ?? 0),
                0,
              ) - (hold.discount ?? 0),
            );
            return (
              <div className="held-row" key={hold.id}>
                <div>
                  <strong>
                    {hold.customerName}
                    {hold.wholesale ? ` · ${dict.wholesaleBill}` : ''}
                  </strong>
                  <div className="page-sub">
                    {new Date(hold.heldAt).toLocaleString('en-PK')} · {hold.lines.length} ·{' '}
                    <Money value={formatRs(total)} />
                  </div>
                </div>
                <div className="held-actions">
                  <button type="button" className="btn btn-primary" disabled={busy} onClick={() => onResume(hold)}>
                    {dict.resumeSale}
                  </button>
                  <button type="button" className="btn btn-ghost" disabled={busy} onClick={() => onDiscard(hold)}>
                    {dict.discardHold}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
