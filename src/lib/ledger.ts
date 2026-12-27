import type { Dict } from './i18n';
import { txnLabel } from './labels';
import type { Customer, Sale, ShopTxn } from './types';

export interface LedgerRow {
  id: string;
  date: string;
  description: string;
  debit: number;
  credit: number;
  balance: number;
}

function withNote(label: string, note: string) {
  return note ? `${label} — ${note}` : label;
}

/** Customer ledger: sale total = debit (receivable↑), paid = credit (receivable↓) */
export function buildCustomerLedger(customer: Customer, sales: Sale[]): LedgerRow[] {
  const opening = customer.balance;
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

export function buildCustomerLedgerFromTxns(txns: ShopTxn[], dict?: Dict): LedgerRow[] {
  const rows: LedgerRow[] = [];
  const saleLabel = dict?.txnSale ?? 'Sale / فروخت';
  const payLabel = dict?.txnCollection ?? 'Payment received / وصولی';
  const returnLabel = dict?.txnSaleReturn ?? 'Sale return / سیل واپسی';
  const openingLabel = dict?.txnOpening ?? 'Opening balance / ابتدائی بیلنس';

  for (const txn of txns) {
    const closing = txn.customerClosingBalance ?? 0;
    if (txn.type === 'SALE') {
      if (txn.amount <= 0) continue;
      rows.push({
        id: `${txn.id}-sale`,
        date: txn.date,
        description: withNote(saleLabel, txn.note),
        debit: txn.amount,
        credit: 0,
        balance: (txn.customerOpeningBalance ?? 0) + txn.amount,
      });
      if (txn.paid > 0) {
        rows.push({
          id: `${txn.id}-pay`,
          date: txn.date,
          description: payLabel,
          debit: 0,
          credit: txn.paid,
          balance: closing,
        });
      } else {
        rows[rows.length - 1].balance = closing;
      }
      continue;
    }
    if (txn.type === 'CUSTOMER_PAYMENT') {
      rows.push({
        id: txn.id,
        date: txn.date,
        description: withNote(payLabel, txn.note),
        debit: 0,
        credit: txn.amount,
        balance: closing,
      });
      continue;
    }
    if (txn.type === 'SALE_RETURN') {
      const credit = txn.remaining;
      if (credit > 0 || txn.customerOpeningBalance !== txn.customerClosingBalance) {
        rows.push({
          id: txn.id,
          date: txn.date,
          description: withNote(returnLabel, txn.note),
          debit: 0,
          credit: credit || txn.amount,
          balance: closing,
        });
      }
      continue;
    }
    if (txn.type === 'CUSTOMER_OPENING') {
      rows.push({
        id: txn.id,
        date: txn.date,
        description: openingLabel,
        debit: txn.amount > 0 ? txn.amount : 0,
        credit: txn.amount < 0 ? Math.abs(txn.amount) : 0,
        balance: closing,
      });
      continue;
    }
    rows.push({
      id: txn.id,
      date: txn.date,
      description: txn.note || (dict ? txnLabel(txn.type, dict) : txn.type),
      debit: txn.amount > 0 ? txn.amount : 0,
      credit: txn.amount < 0 ? Math.abs(txn.amount) : 0,
      balance: closing,
    });
  }
  return rows;
}

/** Vendor ledger: purchase unpaid = credit (payable↑), payment/return credit = debit (payable↓) */
export function buildVendorLedgerFromTxns(txns: ShopTxn[], dict?: Dict): LedgerRow[] {
  const rows: LedgerRow[] = [];
  const buyLabel = dict?.txnPurchase ?? 'Purchase / خریداری';
  const paidLabel = dict?.paid ?? 'Paid on purchase / خریداری پر ادا';
  const vendorPayLabel = dict?.txnVendorPayment ?? 'Vendor payment / سپلائر ادائیگی';
  const returnLabel = dict?.txnPurchaseReturn ?? 'Purchase return / خریداری واپسی';
  const openingLabel = dict?.txnOpening ?? 'Opening balance / ابتدائی بیلنس';

  for (const txn of txns) {
    const closing = txn.vendorClosingBalance ?? 0;
    if (txn.type === 'PURCHASE') {
      rows.push({
        id: `${txn.id}-buy`,
        date: txn.date,
        description: withNote(buyLabel, txn.note),
        debit: 0,
        credit: txn.amount,
        balance: (txn.vendorOpeningBalance ?? 0) + txn.amount,
      });
      if (txn.paid > 0) {
        rows.push({
          id: `${txn.id}-pay`,
          date: txn.date,
          description: paidLabel,
          debit: txn.paid,
          credit: 0,
          balance: closing,
        });
      } else {
        rows[rows.length - 1].balance = closing;
      }
      continue;
    }
    if (txn.type === 'VENDOR_PAYMENT') {
      rows.push({
        id: txn.id,
        date: txn.date,
        description: withNote(vendorPayLabel, txn.note),
        debit: txn.amount,
        credit: 0,
        balance: closing,
      });
      continue;
    }
    if (txn.type === 'PURCHASE_RETURN') {
      rows.push({
        id: txn.id,
        date: txn.date,
        description: withNote(returnLabel, txn.note),
        debit: txn.remaining || txn.amount,
        credit: 0,
        balance: closing,
      });
      continue;
    }
    if (txn.type === 'VENDOR_OPENING') {
      rows.push({
        id: txn.id,
        date: txn.date,
        description: openingLabel,
        debit: 0,
        credit: txn.amount,
        balance: closing,
      });
      continue;
    }
    rows.push({
      id: txn.id,
      date: txn.date,
      description: txn.note || (dict ? txnLabel(txn.type, dict) : txn.type),
      debit: 0,
      credit: txn.amount > 0 ? txn.amount : 0,
      balance: closing,
    });
  }
  return rows;
}
