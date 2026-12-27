import { useEffect, useState } from 'react';
import { Toast } from '../components/Toast';
import { ConfirmDialog, Field, PageHeader } from '../components/ui';
import { useStore } from '../context/StoreContext';
import type { ShopSettings } from '../lib/types';

const empty: ShopSettings = {
  shopName: 'Bait ul Hamd',
  shopNameUr: 'بیت الحمد',
  phone: '',
  address: '',
  logoUrl: '',
  invoiceFooter: '',
  invoiceFooterUr: '',
  nextInvoiceNo: 1,
  disabledAccountIds: [],
  defaultLowStockAt: 2,
};

export function Settings() {
  const { dict, state, saveSettings } = useStore();
  const [form, setForm] = useState<ShopSettings>(state.settings ?? empty);
  const [toast, setToast] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  useEffect(() => {
    if (state.settings) setForm(state.settings);
  }, [state.settings]);

  const toggleAccount = (id: string) => {
    setForm((prev) => ({
      ...prev,
      disabledAccountIds: prev.disabledAccountIds.includes(id)
        ? prev.disabledAccountIds.filter((row) => row !== id)
        : [...prev.disabledAccountIds, id],
    }));
  };

  const save = async () => {
    if (busy) return;
    setBusy(true);
    try {
      await saveSettings(form);
      setToast(dict.successSettings);
      setConfirmOpen(false);
    } catch (err) {
      setToast(err instanceof Error ? err.message : dict.apiError);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <PageHeader title={dict.settings} subtitle={dict.settingsSub} />
      <section className="panel">
        <form
          className="form-grid"
          onSubmit={(e) => {
            e.preventDefault();
            setConfirmOpen(true);
          }}
        >
          <Field label={dict.shopName}>
            <input value={form.shopName} onChange={(e) => setForm({ ...form, shopName: e.target.value })} />
          </Field>
          <Field label={dict.nameUr}>
            <input value={form.shopNameUr} onChange={(e) => setForm({ ...form, shopNameUr: e.target.value })} />
          </Field>
          <Field label={dict.shopPhone}>
            <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
          </Field>
          <Field label={dict.shopAddress}>
            <input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
          </Field>
          <Field label={dict.shopLogo}>
            <input value={form.logoUrl} onChange={(e) => setForm({ ...form, logoUrl: e.target.value })} />
          </Field>
          <Field label={dict.invoiceFooter}>
            <input
              value={form.invoiceFooter}
              onChange={(e) => setForm({ ...form, invoiceFooter: e.target.value })}
            />
          </Field>
          <Field label={dict.invoiceFooterUr}>
            <input
              value={form.invoiceFooterUr}
              onChange={(e) => setForm({ ...form, invoiceFooterUr: e.target.value })}
            />
          </Field>
          <Field label={dict.nextInvoiceNo}>
            <input
              type="number"
              min={1}
              value={form.nextInvoiceNo}
              onChange={(e) => setForm({ ...form, nextInvoiceNo: Math.max(1, Number(e.target.value) || 1) })}
            />
          </Field>
          <Field label={dict.defaultLowStock}>
            <input
              type="number"
              min={0}
              value={form.defaultLowStockAt}
              onChange={(e) =>
                setForm({ ...form, defaultLowStockAt: Math.max(0, Number(e.target.value) || 0) })
              }
            />
          </Field>
          <div>
            <p className="page-sub">{dict.paymentMethods}</p>
            {state.accounts.map((account) => (
              <label key={account.id} style={{ display: 'flex', gap: '0.5rem', marginTop: '0.4rem' }}>
                <input
                  type="checkbox"
                  checked={!form.disabledAccountIds.includes(account.id)}
                  onChange={() => toggleAccount(account.id)}
                />
                {account.name}
              </label>
            ))}
          </div>
          <button type="submit" className="btn btn-primary" disabled={busy}>
            {busy ? dict.loading : dict.save}
          </button>
        </form>
      </section>
      <ConfirmDialog
        open={confirmOpen}
        title={dict.confirmSaveTitle}
        body={dict.confirmSaveBody}
        confirmLabel={dict.confirm}
        cancelLabel={dict.cancel}
        busyLabel={dict.loading}
        busy={busy}
        onCancel={() => {
          if (!busy) setConfirmOpen(false);
        }}
        onConfirm={() => void save()}
      />
      {toast ? <Toast message={toast} onClose={() => setToast(null)} /> : null}
    </div>
  );
}
