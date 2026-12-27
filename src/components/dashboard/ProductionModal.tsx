import { useEffect, useMemo, useState } from 'react';
import { ConfirmDialog, EmptyState, Field, Modal, Money } from '../ui';
import { useStore } from '../../context/StoreContext';

export function ProductionModal({
  open,
  onClose,
  onToast,
}: {
  open: boolean;
  onClose: () => void;
  onToast: (message: string, tone?: 'success' | 'warn' | 'error') => void;
}) {
  const { dict, state, runProduction, formatRs } = useStore();
  const [recipeId, setRecipeId] = useState(state.recipes[0]?.id ?? '');
  const [qty, setQty] = useState(5);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    setRecipeId(state.recipes[0]?.id ?? '');
    setQty(5);
    setConfirmOpen(false);
  }, [open]);

  const recipe = state.recipes.find((r) => r.id === recipeId);

  const preview = useMemo(() => {
    if (!recipe) return null;
    const rows = recipe.ingredients.map((ing) => {
      const raw = state.products.find((p) => p.id === ing.productId);
      const need = ing.qtyPerUnit * qty;
      const have = raw?.qtyOnHand ?? 0;
      return {
        name: raw?.name ?? ing.productId,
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
      finishedName: finished?.name ?? '',
    };
  }, [recipe, qty, state.products]);

  const run = async () => {
    if (busy || !recipeId || qty < 1) return;
    setBusy(true);
    const res = await runProduction(recipeId, qty);
    setBusy(false);
    if (!res.ok) {
      onToast(`${dict.notEnough}: ${res.error}`, 'error');
      setConfirmOpen(false);
      return;
    }
    onToast(dict.successProd);
    setConfirmOpen(false);
    onClose();
  };

  return (
    <>
      <Modal
        open={open}
        title={dict.runProduction}
        subtitle={dict.tipProd}
        onClose={busy ? () => undefined : onClose}
        wide
        footer={
          <>
            <button type="button" className="btn btn-ghost" onClick={onClose} disabled={busy}>
              {dict.cancel}
            </button>
            <button
              type="button"
              className="btn btn-primary"
              disabled={busy || !preview?.ok}
              onClick={() => {
                if (busy || !preview?.ok) return;
                setConfirmOpen(true);
              }}
            >
              {busy ? dict.loading : dict.runProduction}
            </button>
          </>
        }
      >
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
            </>
          ) : (
            <EmptyState message={dict.empty} />
          )}
        </div>
      </Modal>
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
    </>
  );
}
