import type { Account, SaleLine } from './types';

export function lineGross(line: Pick<SaleLine, 'qty' | 'unitPrice'>) {
  return Math.round(line.qty * line.unitPrice);
}

export function lineNet(line: Pick<SaleLine, 'qty' | 'unitPrice' | 'discount'>) {
  return Math.max(0, lineGross(line) - Math.max(0, Math.round(line.discount ?? 0)));
}

export function ticketTotals(lines: SaleLine[], billDiscount: number) {
  const subtotal = lines.reduce((sum, line) => sum + lineNet(line), 0);
  const discount = Math.min(Math.max(0, Math.round(billDiscount) || 0), subtotal);
  const total = subtotal - discount;
  return { subtotal, discount, total };
}

export function paymentSum(payments: { amount: number }[]) {
  return payments.reduce((sum, row) => sum + Math.max(0, Math.round(row.amount) || 0), 0);
}

export function saleReturnValue(
  sale: { discount?: number; lines: SaleLine[] },
  productId: string,
  qty: number,
) {
  const nets = sale.lines.map((line) => lineNet(line));
  const subtotal = nets.reduce((sum, value) => sum + value, 0);
  const bill = Math.min(Math.max(0, sale.discount ?? 0), subtotal);
  const index = sale.lines.findIndex((line) => line.productId === productId);
  if (index < 0) return 0;
  const share = subtotal > 0 ? Math.round((bill * nets[index]) / subtotal) : 0;
  const net = Math.max(0, nets[index] - share);
  const sold = sale.lines[index].qty;
  return sold > 0 ? Math.round((net * qty) / sold) : 0;
}

export function accountMethodLabel(account: Account, easy: boolean) {
  if (account.type === 'CASH') return easy ? 'نقد' : 'Cash';
  if (account.type === 'BANK') return easy ? 'بینک' : 'Bank';
  const name = `${account.name} ${account.nameUr}`.toLowerCase();
  if (name.includes('jazz')) return 'JazzCash';
  if (name.includes('paisa') || name.includes('easypaisa')) return 'EasyPaisa';
  if (name.includes('card') || name.includes('کارڈ')) return easy ? 'کارڈ' : 'Card';
  return easy && account.nameUr ? account.nameUr : account.name;
}
