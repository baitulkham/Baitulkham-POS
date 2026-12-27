import { Field, Money } from './ui';
import { useStore } from '../context/StoreContext';
import { accountMethodLabel, paymentSum } from '../lib/sale-ticket';
import type { SalePayment } from '../lib/types';

export function SalePayPanel({
  total,
  payments,
  billDiscount,
  onPayments,
  onBillDiscount,
}: {
  total: number;
  payments: SalePayment[];
  billDiscount: number;
  onPayments: (next: SalePayment[]) => void;
  onBillDiscount: (value: number) => void;
}) {
  const { dict, lang, state, formatRs, can } = useStore();
  const easy = lang === 'easy';
  const disabled = new Set(state.settings?.disabledAccountIds ?? []);
  const accounts = state.accounts.filter(
    (account) => account.active !== false && !disabled.has(account.id),
  );
  const paid = paymentSum(payments);
  const credit = Math.max(0, total - paid);
  const fullDiscount = can('sales.view_all');

  const setPay = (index: number, patch: Partial<SalePayment>) => {
    onPayments(payments.map((row, i) => (i === index ? { ...row, ...patch } : row)));
  };

  const addAccount = (accountId: string) => {
    const used = new Set(payments.map((row) => row.accountId));
    if (used.has(accountId)) return;
    if (!payments.length) {
      onPayments([{ accountId, amount: total }]);
      return;
    }
    const left = Math.max(0, total - paid);
    if (left > 0) {
      onPayments([...payments, { accountId, amount: left }]);
      return;
    }
    const next = payments.map((row) => ({ ...row }));
    const last = next[next.length - 1];
    const split = Math.floor((last?.amount ?? 0) / 2);
    if (!last || split <= 0) {
      onPayments([...payments, { accountId, amount: 1 }]);
      return;
    }
    last.amount -= split;
    onPayments([...next, { accountId, amount: split }]);
  };

  return (
    <>
      <Field
        label={dict.billDiscount}
        hint={fullDiscount ? undefined : dict.salesmanDiscountMax}
      >
        <input
          type="number"
          min={0}
          value={billDiscount}
          onChange={(e) => onBillDiscount(Math.max(0, Math.round(Number(e.target.value) || 0)))}
        />
      </Field>

      <div className="pay-methods">
        <span className="page-sub">{dict.mixedPay}</span>
        <div className="pay-method-row">
          {accounts.map((account) => (
            <button
              key={account.id}
              type="button"
              className={`chip${payments.some((row) => row.accountId === account.id) ? ' warn' : ''}`}
              onClick={() => addAccount(account.id)}
            >
              {accountMethodLabel(account, easy)}
            </button>
          ))}
        </div>
      </div>

      {payments.map((pay, index) => (
        <div className="pay-split" key={`${pay.accountId}-${index}`}>
          <Field label={dict.accounts}>
            <select
              value={pay.accountId}
              onChange={(e) => setPay(index, { accountId: e.target.value })}
            >
              {accounts.map((account) => (
                <option key={account.id} value={account.id}>
                  {accountMethodLabel(account, easy)} · {account.name} · {formatRs(account.balance)}
                </option>
              ))}
            </select>
          </Field>
          <Field label={dict.paidNow}>
            <input
              type="number"
              min={0}
              value={pay.amount}
              onChange={(e) => setPay(index, { amount: Math.max(0, Math.round(Number(e.target.value) || 0)) })}
            />
          </Field>
          {payments.length > 1 ? (
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => onPayments(payments.filter((_, i) => i !== index))}
            >
              {dict.close}
            </button>
          ) : null}
        </div>
      ))}

      <div className="ticket-sums">
        <div>
          <span>{dict.discount}</span>
          <Money value={formatRs(billDiscount)} />
        </div>
        <div>
          <span>{dict.total}</span>
          <strong className="ticket-total">
            <Money value={formatRs(total)} />
          </strong>
        </div>
        <div>
          <span>{dict.paidNow}</span>
          <Money value={formatRs(paid)} />
        </div>
        <div>
          <span>{dict.payUdhaar}</span>
          <Money value={formatRs(credit)} />
        </div>
      </div>
    </>
  );
}
