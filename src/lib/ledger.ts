import type { Customer, Sale } from './types';

export interface LedgerRow {
  id: string;
  date: string;
  description: string;
  debit: number;
  credit: number;
  balance: number;
}

/** Customer ledger: sale total = debit (receivable↑), paid = credit (receivable↓) */
export function buildCustomerLedger(customer: Customer, sales: Sale[]): LedgerRow[] {
  const opening = customer.balance;
  // Reconstruct opening by subtracting net of all sales for this customer
  // Live balance already includes sales; for ledger we treat stored balance as "current"
  // and build rows from sales, then show opening as current - net(sales).
  const related = sales
    .filter((s) => s.customerId === customer.id)
    .slice()
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

  const netFromSales = related.reduce((a, s) => a + (s.total - s.paid), 0);
  let running = opening - netFromSales;

  const rows: LedgerRow[] = [
    {
      id: 'opening',
      date: related[0]?.date ?? new Date().toISOString(),
      description: 'Opening balance / ابتدائی بیلنس',
      debit: running > 0 ? running : 0,
      credit: running < 0 ? Math.abs(running) : 0,
      balance: running,
    },
  ];

  for (const sale of related) {
    if (sale.total > 0) {
      running += sale.total;
      rows.push({
        id: `${sale.id}-sale`,
        date: sale.date,
        description: `Sale / فروخت${sale.note ? ` — ${sale.note}` : ''}`,
        debit: sale.total,
        credit: 0,
        balance: running,
      });
    }
    if (sale.paid > 0) {
      running -= sale.paid;
      rows.push({
        id: `${sale.id}-pay`,
        date: sale.date,
        description: 'Payment received / وصولی',
        debit: 0,
        credit: sale.paid,
        balance: running,
      });
    }
  }

  return rows;
}
