import { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { Toast } from '../components/Toast';
import { ConfirmDialog, EmptyState, Field, Modal, Money, PageHeader } from '../components/ui';
import { useStore } from '../context/StoreContext';
import { productLabel } from '../lib/labels';
import type { Recipe, RecipeIngredient } from '../lib/types';

type DraftIng = RecipeIngredient & { key: string };

const blank = (finishedId: string): {
  name: string;
  nameUr: string;
  finishedProductId: string;
  ingredients: DraftIng[];
} => ({
  name: '',
  nameUr: '',
  finishedProductId: finishedId,
  ingredients: [{ key: '1', productId: '', qtyPerUnit: 1 }],
});

export function Recipes() {
  const { dict, lang, state, formatRs, upsertRecipe, deleteRecipe } = useStore();
  const finished = state.products.filter((p) => p.type === 'FINISHED');
  const raws = state.products.filter((p) => p.type === 'RAW_MATERIAL');
  const [form, setForm] = useState(() => blank(finished[0]?.id ?? ''));
  const [editId, setEditId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [confirmSave, setConfirmSave] = useState(false);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [busy, setBusy] = useState(false);

  const startEdit = (r: Recipe) => {
    setEditId(r.id);
    setForm({
      name: r.name,
      nameUr: r.nameUr,
      finishedProductId: r.finishedProductId,
      ingredients: r.ingredients.map((i, idx) => ({ ...i, key: String(idx) })),
    });
    setShowForm(true);
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const ingredients = form.ingredients.filter((i) => i.productId && i.qtyPerUnit > 0);
    if (busy || !form.name.trim() || !form.finishedProductId || !ingredients.length) return;
    setConfirmSave(true);
  };

  const saveRecipe = async () => {
    if (busy) return;
    const ingredients = form.ingredients.filter((i) => i.productId && i.qtyPerUnit > 0);
    if (!form.name.trim() || !form.finishedProductId || !ingredients.length) return;
    setBusy(true);
    try {
      await upsertRecipe(
        {
          name: form.name,
          nameUr: form.nameUr,
          finishedProductId: form.finishedProductId,
          ingredients: ingredients.map(({ productId, qtyPerUnit }) => ({ productId, qtyPerUnit })),
        },
        editId ?? undefined,
      );
      setToast(dict.successSaved);
      setForm(blank(finished[0]?.id ?? ''));
      setEditId(null);
      setShowForm(false);
      setConfirmSave(false);
    } catch (err) {
      setToast(err instanceof Error ? err.message : dict.apiError);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <PageHeader
        title={dict.recipes}
        subtitle={dict.recipesSub}
        actions={
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              setShowForm(true);
              setEditId(null);
              setForm(blank(finished[0]?.id ?? ''));
            }}
          >
            {dict.add}
          </button>
        }
      />

      <section className="panel">
        {state.recipes.length === 0 ? (
          <EmptyState message={dict.empty} />
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>{dict.recipe}</th>
                  <th>{dict.finishedGood}</th>
                  <th>{dict.ingredients}</th>
                  <th>{dict.unitCost}</th>
                  <th>{dict.status}</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {state.recipes.map((r) => {
                  const fin = state.products.find((p) => p.id === r.finishedProductId);
                  const unitCost = r.ingredients.reduce((sum, i) => {
                    const raw = state.products.find((p) => p.id === i.productId);
                    return sum + i.qtyPerUnit * (raw?.costPrice ?? 0);
                  }, 0);
                  const used = state.productionRuns.some((run) => run.recipeId === r.id);
                  return (
                    <tr key={r.id}>
                      <td>
                        <div style={{ fontWeight: 600 }}>{r.name}</div>
                        <small style={{ color: 'var(--muted)' }}>{r.nameUr}</small>
                      </td>
                      <td>{productLabel(fin, lang, '—')}</td>
                      <td>
                        {r.ingredients.map((i) => {
                          const raw = state.products.find((p) => p.id === i.productId);
                          return (
                            <div key={i.productId}>
                              <small>
                                {productLabel(raw, lang, i.productId)}: {i.qtyPerUnit} {raw?.unit}
                              </small>
                            </div>
                          );
                        })}
                      </td>
                      <td>
                        <Money value={formatRs(Math.round(unitCost))} />
                      </td>
                      <td>
                        <span className={`chip ${used ? 'good' : ''}`}>
                          {used ? dict.usedInProduction : dict.draft}
                        </span>
                      </td>
                      <td style={{ display: 'flex', gap: '0.35rem' }}>
                        <button type="button" className="btn btn-ghost" onClick={() => startEdit(r)}>
                          {dict.edit}
                        </button>
                        <button type="button" className="btn btn-danger-soft" onClick={() => setDeleteId(r.id)}>
                          {dict.delete}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <Modal
        open={showForm}
        title={editId ? dict.edit : dict.add}
        onClose={() => {
          if (busy) return;
          setShowForm(false);
          setEditId(null);
        }}
        wide
        footer={
          <>
            <button type="button" className="btn btn-ghost" onClick={() => setShowForm(false)} disabled={busy}>
              {dict.cancel}
            </button>
            <button type="submit" form="recipe-form" className="btn btn-primary" disabled={busy}>
              {busy ? dict.loading : dict.save}
            </button>
          </>
        }
      >
        <form id="recipe-form" className="form-grid" onSubmit={submit}>
          <div className="form-2col">
            <Field label={dict.name}>
              <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
            </Field>
            <Field label={dict.nameUr}>
              <input value={form.nameUr} onChange={(e) => setForm({ ...form, nameUr: e.target.value })} />
            </Field>
            <Field label={dict.finishedGood}>
              <select
                value={form.finishedProductId}
                onChange={(e) => setForm({ ...form, finishedProductId: e.target.value })}
              >
                {finished.map((p) => (
                  <option key={p.id} value={p.id}>
                    {productLabel(p, lang)}
                  </option>
                ))}
              </select>
            </Field>
          </div>
          <div className="line-builder">
            <strong>{dict.ingredients}</strong>
            {form.ingredients.map((ing) => (
              <div className="line-row line-row-recipe" key={ing.key}>
                <Field label={dict.item}>
                  <select
                    value={ing.productId}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        ingredients: form.ingredients.map((x) =>
                          x.key === ing.key ? { ...x, productId: e.target.value } : x,
                        ),
                      })
                    }
                  >
                    <option value="">—</option>
                    {raws.map((p) => (
                      <option key={p.id} value={p.id}>
                        {productLabel(p, lang)} ({p.unit})
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label={dict.qty}>
                  <input
                    type="number"
                    min={0.01}
                    step="0.01"
                    value={ing.qtyPerUnit}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        ingredients: form.ingredients.map((x) =>
                          x.key === ing.key ? { ...x, qtyPerUnit: Number(e.target.value) } : x,
                        ),
                      })
                    }
                  />
                </Field>
                <button
                  type="button"
                  className="btn btn-danger-soft"
                  onClick={() =>
                    setForm({
                      ...form,
                      ingredients: form.ingredients.filter((x) => x.key !== ing.key),
                    })
                  }
                  disabled={form.ingredients.length === 1}
                >
                  <Trash2 size={16} />
                </button>
              </div>
            ))}
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() =>
                setForm({
                  ...form,
                  ingredients: [...form.ingredients, { key: String(Date.now()), productId: '', qtyPerUnit: 1 }],
                })
              }
            >
              <Plus size={16} /> {dict.addIngredient}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={confirmSave}
        title={dict.confirmSaveTitle}
        body={dict.confirmSaveBody}
        confirmLabel={dict.confirm}
        cancelLabel={dict.cancel}
        busyLabel={dict.loading}
        busy={busy}
        onCancel={() => {
          if (!busy) setConfirmSave(false);
        }}
        onConfirm={() => void saveRecipe()}
      />
      <ConfirmDialog
        open={Boolean(deleteId)}
        title={dict.confirmDeleteTitle}
        body={dict.confirmDeleteBody}
        confirmLabel={dict.delete}
        cancelLabel={dict.cancel}
        busyLabel={dict.loading}
        danger
        busy={deleteBusy}
        onCancel={() => {
          if (!deleteBusy) setDeleteId(null);
        }}
        onConfirm={() => {
          if (!deleteId || deleteBusy) return;
          setDeleteBusy(true);
          void deleteRecipe(deleteId)
            .then((res) => {
              setToast(res.ok ? dict.successDeleted : res.error);
              setDeleteId(null);
            })
            .finally(() => setDeleteBusy(false));
        }}
      />
      <Toast message={toast} onClose={() => setToast(null)} />
    </div>
  );
}
