import { useMemo, useState } from 'react';
import { Toast } from '../components/Toast';
import { ConfirmDialog, EmptyState, Field, Money, PageHeader } from '../components/ui';
import { useStore } from '../context/StoreContext';
import { useQueryFlag } from '../hooks/useQueryFlag';
import { productLabel } from '../lib/labels';

export function Production() {
  const { dict, lang, state, runProduction, formatRs } = useStore();
  const [recipeId, setRecipeId] = useState(state.recipes[0]?.id ?? '');
  const [qty, setQty] = useState(5);
  const [toast, setToast] = useState<string | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  useQueryFlag('new', () => {
    document.getElementById('production-form')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  const recipe = state.recipes.find((r) => r.id === recipeId);

  const preview = useMemo(() => {
    if (!recipe) return null;
    const rows = recipe.ingredients.map((ing) => {
      const raw = state.products.find((p) => p.id === ing.productId);
      const need = ing.qtyPerUnit * qty;
      const have = raw?.qtyOnHand ?? 0;
      return {
        name: raw ? productLabel(raw, lang) : ing.productId,
        unit: raw?.unit ?? '',
        need,
        have,
        ok: have >= need,
        cost: need * (raw?.costPrice ?? 0),
      };
    });
    const maxMake = Math.min(
      ...recipe.ingredients.map((ing) => {
        const raw = state.products.find((p) => p.id === ing.productId);
        if (!raw || ing.qtyPerUnit <= 0) return 0;
        return Math.floor(raw.qtyOnHand / ing.qtyPerUnit);
      }),
    );
    const finished = state.products.find((p) => p.id === recipe.finishedProductId);
    return {
      rows,
      maxMake,
      ok: rows.every((r) => r.ok),
      totalCost: rows.reduce((a, r) => a + r.cost, 0),
      finishedName: finished ? productLabel(finished, lang) : '',
      finishedOnHand: finished?.qtyOnHand ?? 0,
    };
  }, [recipe, qty, state.products, lang]);

  const run = async () => {
    if (busy || !recipeId || qty < 1) return;
    setBusy(true);
    const res = await runProduction(recipeId, qty);
    setBusy(false);
    if (!res.ok) {
      setToast(`${dict.notEnough}: ${res.error}`);
      setConfirmOpen(false);
      return;
    }
    setToast(dict.successProd);
    setConfirmOpen(false);
  };

  return (
    <div>
      <PageHeader title={dict.production} subtitle={dict.tipProd} />

      <div className="prod-layout" id="production-form">
        <section className="panel">
          <div className="form-grid">
            <Field label={dict.recipe}>
              <select value={recipeId} onChange={(e) => setRecipeId(e.target.value)}>
                {state.recipes.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name} / {r.nameUr}
                  </option>
                ))}
              </select>
            </Field>
            <Field label={dict.produceQty}>
              <div className="qty-big">
                <button type="button" className="btn btn-ghost" onClick={() => setQty((n) => Math.max(1, n - 1))}>
                  −
                </button>
                <input type="number" min={1} value={qty} onChange={(e) => setQty(Number(e.target.value))} />
                <button type="button" className="btn btn-ghost" onClick={() => setQty((n) => n + 1)}>
                  +
                </button>
              </div>
            </Field>
            {preview ? (
              <>
                <div className="chip-row">
                  <span className="chip good">
                    {dict.canMake}: {preview.maxMake}
                  </span>
                  <span className="chip">
                    {dict.unitCost}: <Money value={formatRs(qty ? Math.round(preview.totalCost / qty) : 0)} />
                  </span>
                  <span className="chip warn">
                    {dict.cost}: <Money value={formatRs(preview.totalCost)} />
                  </span>
                </div>
                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>{dict.item}</th>
                        <th>{dict.need}</th>
                        <th>{dict.have}</th>
                        <th>{dict.status}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {preview.rows.map((r) => (
                        <tr key={r.name}>
                          <td>{r.name}</td>
                          <td>
                            {r.need} {r.unit}
                          </td>
                          <td>
                            {r.have} {r.unit}
                          </td>
                          <td>
                            <span className={`chip ${r.ok ? 'good' : 'warn'}`}>{r.ok ? 'OK' : dict.notEnough}</span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {!preview.ok ? <p className="page-sub">{dict.notEnough}</p> : null}
                <button
                  type="button"
                  className="btn btn-primary"
                  disabled={busy || !preview.ok}
                  onClick={() => {
                    if (busy || !preview.ok) return;
                    setConfirmOpen(true);
                  }}
                >
                  {busy ? dict.loading : dict.runProduction}
                </button>
              </>
            ) : (
              <EmptyState message={dict.empty} />
            )}
          </div>
        </section>
        <aside className="panel">
          <h3>{dict.confirmProductionTitle}</h3>
          <p className="page-sub">
            {preview?.finishedName} × {qty}
          </p>
          <div className="note-banner">
            {dict.stockOut}: {preview?.rows.map((r) => `${r.name} ${r.need}${r.unit}`).join(', ') || '—'}
          </div>
          <div className="note-banner">
            {dict.stockIn}: {preview?.finishedName} ({preview ? preview.finishedOnHand : 0} →{' '}
            {preview ? preview.finishedOnHand + qty : qty})
          </div>
        </aside>
      </div>

      <section className="panel" style={{ marginTop: '1rem' }}>
        <h3>{dict.productionHistory}</h3>
        {state.productionRuns.length === 0 ? (
          <EmptyState message={dict.empty} />
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>{dict.date}</th>
                  <th>{dict.recipe}</th>
                  <th>{dict.finishedGood}</th>
                  <th>{dict.qty}</th>
                  <th>{dict.cost}</th>
                  <th>{dict.batches}</th>
                </tr>
              </thead>
              <tbody>
                {state.productionRuns.map((runItem) => {
                  const r = state.recipes.find((x) => x.id === runItem.recipeId);
                  const finished = state.products.find((p) => p.id === r?.finishedProductId);
                  const batch = state.batches.find((b) => b.id === runItem.batchId);
                  return (
                    <tr key={runItem.id}>
                      <td>{new Date(runItem.date).toLocaleString('en-PK')}</td>
                      <td>{r?.name}</td>
                      <td>{productLabel(finished, lang, '—')}</td>
                      <td>{runItem.qtyProduced}</td>
                      <td>
                        <Money value={formatRs(runItem.totalRawCost)} />
                      </td>
                      <td>{batch ? `${batch.qtyRemaining} / ${batch.qtyReceived}` : runItem.batchId ?? '—'}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <ConfirmDialog
        open={confirmOpen}
        title={dict.confirmProductionTitle}
        body={`${dict.confirmProductionBody} ${preview?.finishedName ?? ''} × ${qty}`}
        confirmLabel={dict.confirm}
        cancelLabel={dict.cancel}
        busyLabel={dict.loading}
        busy={busy}
        onCancel={() => {
          if (!busy) setConfirmOpen(false);
        }}
        onConfirm={() => void run()}
      />
      <Toast message={toast} onClose={() => setToast(null)} />
    </div>
  );
}
