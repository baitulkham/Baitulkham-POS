import { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { Toast } from '../components/Toast';
import { useStore } from '../context/StoreContext';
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
  const { dict, state, upsertRecipe, deleteRecipe } = useStore();
  const finished = state.products.filter((p) => p.type === 'FINISHED');
  const raws = state.products.filter((p) => p.type === 'RAW_MATERIAL');
  const [form, setForm] = useState(() => blank(finished[0]?.id ?? ''));
  const [editId, setEditId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);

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
    if (!form.name.trim() || !form.finishedProductId || !ingredients.length) return;
    upsertRecipe(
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
  };

  return (
    <div>
      <div className="topbar" style={{ marginBottom: '0.75rem', padding: 0 }}>
        <div>
          <h2 className="page-title">{dict.recipes}</h2>
          <p className="page-sub">{dict.tipProd}</p>
        </div>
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
      </div>

      {showForm ? (
        <form className="panel form-grid" style={{ marginBottom: '1rem' }} onSubmit={submit}>
          <h3>{editId ? dict.edit : dict.add}</h3>
          <div className="form-2col">
            <div className="field">
              <label>{dict.name}</label>
              <input
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                required
              />
            </div>
            <div className="field">
              <label>{dict.nameUr}</label>
              <input
                value={form.nameUr}
                onChange={(e) => setForm({ ...form, nameUr: e.target.value })}
              />
            </div>
            <div className="field">
              <label>{dict.finishedGood}</label>
              <select
                value={form.finishedProductId}
                onChange={(e) => setForm({ ...form, finishedProductId: e.target.value })}
              >
                {finished.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="line-builder">
            <strong>{dict.ingredients}</strong>
            {form.ingredients.map((ing) => (
              <div className="line-row line-row-recipe" key={ing.key}>
                <div className="field">
                  <label>Raw</label>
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
                        {p.name} ({p.unit})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="field">
                  <label>Per unit</label>
                  <input
                    type="number"
                    min={0.01}
                    step="0.01"
                    value={ing.qtyPerUnit}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        ingredients: form.ingredients.map((x) =>
                          x.key === ing.key
                            ? { ...x, qtyPerUnit: Number(e.target.value) }
                            : x,
                        ),
                      })
                    }
                  />
                </div>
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
                  ingredients: [
                    ...form.ingredients,
                    { key: String(Date.now()), productId: '', qtyPerUnit: 1 },
                  ],
                })
              }
            >
              <Plus size={16} /> Add ingredient
            </button>
          </div>

          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button type="submit" className="btn btn-primary">
              {dict.save}
            </button>
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => {
                setShowForm(false);
                setEditId(null);
              }}
            >
              {dict.cancel}
            </button>
          </div>
        </form>
      ) : null}

      <section className="panel">
        {state.recipes.length === 0 ? (
          <p className="empty">{dict.empty}</p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>{dict.recipe}</th>
                  <th>{dict.finishedGood}</th>
                  <th>{dict.ingredients}</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {state.recipes.map((r) => {
                  const fin = state.products.find((p) => p.id === r.finishedProductId);
                  return (
                    <tr key={r.id}>
                      <td>
                        <div style={{ fontWeight: 600 }}>{r.name}</div>
                        <small style={{ color: 'var(--muted)' }}>{r.nameUr}</small>
                      </td>
                      <td>{fin?.name}</td>
                      <td>
                        {r.ingredients.map((i) => {
                          const raw = state.products.find((p) => p.id === i.productId);
                          return (
                            <div key={i.productId}>
                              <small>
                                {raw?.name}: {i.qtyPerUnit} {raw?.unit}
                              </small>
                            </div>
                          );
                        })}
                      </td>
                      <td style={{ display: 'flex', gap: '0.35rem' }}>
                        <button
                          type="button"
                          className="btn btn-ghost"
                          onClick={() => startEdit(r)}
                        >
                          {dict.edit}
                        </button>
                        <button
                          type="button"
                          className="btn btn-danger-soft"
                          onClick={() => {
                            const res = deleteRecipe(r.id);
                            setToast(res.ok ? dict.successDeleted : res.error);
                          }}
                        >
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
      <Toast message={toast} onClose={() => setToast(null)} />
    </div>
  );
}
