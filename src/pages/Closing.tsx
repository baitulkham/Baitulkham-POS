import { useEffect, useState } from 'react';
import { Toast } from '../components/Toast';
import { ConfirmDialog, Field, Money, PageHeader, PageSkeleton } from '../components/ui';
import { useStore } from '../context/StoreContext';
import { closeShopDayRequest, fetchClosing, reopenShopDayRequest } from '../lib/api';
import type { DayCloseSummary } from '../lib/types';

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="closing-row">
      <span>{label}</span>
      <Money value={value} />
    </div>
  );
}

export function Closing() {
  const { dict, formatRs, currentUser, refreshShop } = useStore();
  const [summary, setSummary] = useState<DayCloseSummary | null>(null);
  const [countedCash, setCountedCash] = useState(0);
  const [note, setNote] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [tone, setTone] = useState<'success' | 'warn' | 'error'>('success');
  const [confirm, setConfirm] = useState<'close' | 'reopen' | null>(null);
  const isAdmin = Boolean(currentUser?.role.isAdmin);

  const notify = (message: string, nextTone: 'success' | 'warn' | 'error' = 'success') => {
    setTone(nextTone);
    setToast(message);
  };

  const apply = (next: DayCloseSummary) => {
    setSummary(next);
    setCountedCash(next.closed ? next.countedCash : next.expectedCash);
    setNote(next.note);
  };

  useEffect(() => {
    setLoading(true);
    void fetchClosing()
      .then(apply)
      .catch((err: unknown) => notify(err instanceof Error ? err.message : dict.apiError, 'error'))
      .finally(() => setLoading(false));
  }, [dict.apiError]);

  const difference = countedCash - (summary?.expectedCash ?? 0);

  const saveClose = async () => {
    if (busy || !summary || summary.closed) return;
    setBusy(true);
    try {
      apply(await closeShopDayRequest({ countedCash, note }));
      await refreshShop();
      notify(dict.successClose);
      setConfirm(null);
    } catch (err) {
      notify(err instanceof Error ? err.message : dict.apiError, 'error');
    } finally {
      setBusy(false);
    }
  };

  const saveReopen = async () => {
    if (busy || !summary?.closed || !isAdmin) return;
    setBusy(true);
    try {
      apply(await reopenShopDayRequest());
      await refreshShop();
      notify(dict.successReopen);
      setConfirm(null);
    } catch (err) {
      notify(err instanceof Error ? err.message : dict.apiError, 'error');
    } finally {
      setBusy(false);
    }
  };

  if (loading || !summary) {
    return <PageSkeleton label={dict.loading} />;
  }

  return (
    <div>
      <PageHeader
        title={dict.closing}
        subtitle={dict.closingSub}
        actions={
          <span className={`badge${summary.closed ? '' : ' badge-ok'}`}>
            {summary.closed ? dict.dayClosedStatus : dict.dayOpenStatus}
          </span>
        }
      />

      <div className="dash-kpis-5" style={{ marginBottom: '1rem' }}>
        <div className="kpi-card gold">
          <div className="label">{dict.expectedCash}</div>
          <div className="value">
            <Money value={formatRs(summary.expectedCash)} />
          </div>
        </div>
        <div className="kpi-card">
          <div className="label">{dict.cashOnHand}</div>
          <div className="value">
            <Money value={formatRs(summary.cashOnHand)} />
          </div>
          <div className="page-sub">{dict.cashDrawerOnly}</div>
        </div>
        <div className={`kpi-card${difference === 0 ? 'good' : 'warn'}`}>
          <div className="label">{dict.cashDifference}</div>
          <div className="value">
            <Money value={formatRs(summary.closed ? summary.difference : difference)} />
          </div>
        </div>
      </div>

      <section className="panel closing-sheet">
        <p className="page-sub" style={{ marginBottom: '0.85rem' }}>
          {summary.day} · {dict.cashDrawerOnly}
        </p>
        <Row label={dict.openingCash} value={formatRs(summary.openingCash)} />
        <Row label={`+ ${dict.cashSalesClose}`} value={formatRs(summary.cashSales)} />
        <Row label={`+ ${dict.collectionsClose}`} value={formatRs(summary.collections)} />
        {summary.otherIn ? <Row label={`+ ${dict.otherInClose}`} value={formatRs(summary.otherIn)} /> : null}
        <Row label={`− ${dict.purchasesClose}`} value={formatRs(summary.purchases)} />
        <Row label={`− ${dict.expensesClose}`} value={formatRs(summary.expenses)} />
        <Row label={`− ${dict.supplierPaysClose}`} value={formatRs(summary.supplierPays)} />
        {summary.drawings ? <Row label={`− ${dict.drawingsClose}`} value={formatRs(summary.drawings)} /> : null}
        {summary.otherOut ? <Row label={`− ${dict.otherOutClose}`} value={formatRs(summary.otherOut)} /> : null}
        <Row label={dict.expectedCash} value={formatRs(summary.expectedCash)} />

        <div className="form-grid" style={{ marginTop: '1rem' }}>
          <Field label={dict.countedCash}>
            <input
              type="number"
              min={0}
              step={1}
              value={countedCash}
              disabled={summary.closed || busy}
              onChange={(e) => setCountedCash(Math.max(0, Math.round(Number(e.target.value) || 0)))}
            />
          </Field>
          <Field label={dict.closeNote}>
            <input
              value={note}
              disabled={summary.closed || busy}
              onChange={(e) => setNote(e.target.value)}
            />
          </Field>
        </div>

        <div className="page-header-actions" style={{ marginTop: '1rem' }}>
          {summary.closed ? (
            isAdmin ? (
              <button type="button" className="btn" disabled={busy} onClick={() => setConfirm('reopen')}>
                {dict.reopenDay}
              </button>
            ) : null
          ) : (
            <button type="button" className="btn btn-primary" disabled={busy} onClick={() => setConfirm('close')}>
              {dict.closeDay}
            </button>
          )}
        </div>
      </section>

      <ConfirmDialog
        open={confirm === 'close'}
        title={dict.confirmCloseTitle}
        body={dict.confirmCloseBody}
        confirmLabel={dict.closeDay}
        cancelLabel={dict.cancel}
        busyLabel={dict.loading}
        busy={busy}
        onCancel={() => {
          if (!busy) setConfirm(null);
        }}
        onConfirm={() => void saveClose()}
      />
      <ConfirmDialog
        open={confirm === 'reopen'}
        title={dict.confirmReopenTitle}
        body={dict.confirmReopenBody}
        confirmLabel={dict.reopenDay}
        cancelLabel={dict.cancel}
        busyLabel={dict.loading}
        busy={busy}
        onCancel={() => {
          if (!busy) setConfirm(null);
        }}
        onConfirm={() => void saveReopen()}
      />
      {toast ? <Toast message={toast} tone={tone} onClose={() => setToast(null)} /> : null}
    </div>
  );
}
