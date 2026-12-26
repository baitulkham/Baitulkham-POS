import { useMemo, useState } from 'react';
import { Toast } from '../components/Toast';
import { useStore } from '../context/StoreContext';

export function Production() {
  const { dict, state, runProduction, formatRs } = useStore();
  const [recipeId, setRecipeId] = useState(state.recipes[0]?.id ?? '');
  const [qty, setQty] = useState(5);
  const [toast, setToast] = useState<string | null>(null);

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
      finishedOnHand: finished?.qtyOnHand ?? 0,
    };
  }, [recipe, qty, state.products]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!recipeId || qty < 1) return;
    const res = runProduction(recipeId, qty);
    if (!res.ok) {
      setToast(`${dict.notEnough}: ${res.error}`);
      return;
    }
    setToast(dict.successProd);
  };

  return (
    <div>
      <h2 className="page-title">{dict.production}</h2>
      <p className="tip">{dict.tipProd}</p>

      <div className="grid-2">
        <form className="panel form-grid" onSubmit={submit}>
          <h3>{dict.runProduction}</h3>

          <div className="field">
            <label>{dict.recipe}</label>
            <select value={recipeId} onChange={(e) => setRecipeId(e.target.value)}>
              {state.recipes.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name} / {r.nameUr}
                </option>
              ))}
            </select>
          </div>

          <div className="field">
            <label>{dict.produceQty}</label>
            <input
              type="number"
              min={1}
              value={qty}
              onChange={(e) => setQty(Number(e.target.value))}
            />
          </div>

          {preview && (
            <>
              <div className="summary-box">
                <div>
                  <div className="k">{dict.canMake}</div>
                  <div className="v">{preview.maxMake}</div>
                </div>
                <div>
                  <div className="k">{dict.cost}</div>
                  <div className="v">{formatRs(preview.totalCost)}</div>
                </div>
                <div>
                  <div className="k">Finished now</div>
                  <div className="v">
                    {preview.finishedOnHand} → {preview.finishedOnHand + qty}
                  </div>
                </div>
              </div>

              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Raw</th>
                      <th>Need</th>
                      <th>Have</th>
                      <th></th>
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
                          <span className={`chip ${r.ok ? 'good' : 'warn'}`}>
                            {r.ok ? 'OK' : dict.notEnough}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}

          <button type="submit" className="btn btn-primary" disabled={!preview?.ok}>
            {dict.save}
          </button>
        </form>

        <section className="panel">
          <h3>Production history</h3>
          {state.productionRuns.length === 0 ? (
            <p className="empty">{dict.empty}</p>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>When</th>
                  <th>{dict.recipe}</th>
                  <th>{dict.qty}</th>
                  <th>{dict.cost}</th>
                </tr>
              </thead>
              <tbody>
                {state.productionRuns.map((run) => {
                  const r = state.recipes.find((x) => x.id === run.recipeId);
                  return (
                    <tr key={run.id}>
                      <td>{new Date(run.date).toLocaleString('en-PK')}</td>
                      <td>{r?.name}</td>
                      <td>{run.qtyProduced}</td>
                      <td>{formatRs(run.totalRawCost)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </section>
      </div>

      <Toast message={toast} onClose={() => setToast(null)} />
    </div>
  );
}
