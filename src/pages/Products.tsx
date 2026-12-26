import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Toast } from '../components/Toast';
import { useStore } from '../context/StoreContext';
import type { Product, ProductType, Segment } from '../lib/types';

const empty = (): Omit<Product, 'id'> => ({
  name: '',
  nameUr: '',
  sku: '',
  segment: 'PERFUME',
  type: 'TRADE_ITEM',
  unit: 'pcs',
  salePrice: 0,
  costPrice: 0,
  qtyOnHand: 0,
  lowStockAt: 5,
});

export function Products() {
  const { dict, state, formatRs, upsertProduct, deleteProduct } = useStore();
  const [segment, setSegment] = useState<Segment | 'ALL'>('ALL');
  const [form, setForm] = useState(empty());
  const [editId, setEditId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);

  const filtered = useMemo(() => {
    const list =
      segment === 'ALL'
        ? state.products
        : state.products.filter((p) => p.segment === segment);
    return [...list].sort((a, b) => a.name.localeCompare(b.name));
  }, [state.products, segment]);

  const startEdit = (p: Product) => {
    setEditId(p.id);
    setForm({
      name: p.name,
      nameUr: p.nameUr,
      sku: p.sku,
      segment: p.segment,
      type: p.type,
      unit: p.unit,
      salePrice: p.salePrice,
      costPrice: p.costPrice,
      qtyOnHand: p.qtyOnHand,
      lowStockAt: p.lowStockAt,
    });
    setShowForm(true);
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.sku.trim()) return;
    upsertProduct(form, editId ?? undefined);
    setToast(dict.successSaved);
    setForm(empty());
    setEditId(null);
    setShowForm(false);
  };

  return (
    <div>
      <div className="topbar" style={{ marginBottom: '0.5rem', padding: 0 }}>
        <h2 className="page-title">{dict.products}</h2>
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => {
            setShowForm(true);
            setEditId(null);
            setForm(empty());
          }}
        >
          {dict.add}
        </button>
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem', margin: '0.75rem 0 1rem' }}>
        <button
          type="button"
          className={`btn ${segment === 'ALL' ? 'btn-primary' : 'btn-ghost'}`}
          onClick={() => setSegment('ALL')}
        >
          All
        </button>
        {(Object.keys(dict.segments) as Segment[]).map((s) => (
          <button
            key={s}
            type="button"
            className={`btn ${segment === s ? 'btn-primary' : 'btn-ghost'}`}
            onClick={() => setSegment(s)}
          >
            {dict.segments[s]}
          </button>
        ))}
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
              <label>{dict.sku}</label>
              <input
                value={form.sku}
                onChange={(e) => setForm({ ...form, sku: e.target.value })}
                required
              />
            </div>
            <div className="field">
              <label>{dict.unit}</label>
              <input
                value={form.unit}
                onChange={(e) => setForm({ ...form, unit: e.target.value })}
              />
            </div>
            <div className="field">
              <label>{dict.segment}</label>
              <select
                value={form.segment}
                onChange={(e) => setForm({ ...form, segment: e.target.value as Segment })}
              >
                {(Object.keys(dict.segments) as Segment[]).map((s) => (
                  <option key={s} value={s}>
                    {dict.segments[s]}
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label>{dict.type}</label>
              <select
                value={form.type}
                onChange={(e) => setForm({ ...form, type: e.target.value as ProductType })}
              >
                <option value="FINISHED">FINISHED</option>
                <option value="RAW_MATERIAL">RAW_MATERIAL</option>
                <option value="TRADE_ITEM">TRADE_ITEM</option>
              </select>
            </div>
            <div className="field">
              <label>{dict.salePrice}</label>
              <input
                type="number"
                value={form.salePrice}
                onChange={(e) => setForm({ ...form, salePrice: Number(e.target.value) })}
              />
            </div>
            <div className="field">
              <label>{dict.cost}</label>
              <input
                type="number"
                value={form.costPrice}
                onChange={(e) => setForm({ ...form, costPrice: Number(e.target.value) })}
              />
            </div>
            <div className="field">
              <label>{dict.onHand}</label>
              <input
                type="number"
                value={form.qtyOnHand}
                onChange={(e) => setForm({ ...form, qtyOnHand: Number(e.target.value) })}
              />
            </div>
            <div className="field">
              <label>{dict.lowAt}</label>
              <input
                type="number"
                value={form.lowStockAt}
                onChange={(e) => setForm({ ...form, lowStockAt: Number(e.target.value) })}
              />
            </div>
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
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Item</th>
                <th>{dict.segment}</th>
                <th>{dict.onHand}</th>
                <th>{dict.valuation}</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((p) => (
                <tr key={p.id}>
                  <td>
                    <Link to={`/products/${p.id}`} style={{ fontWeight: 700, color: 'var(--brand)' }}>
                      {p.name}
                    </Link>
                    <div>
                      <small style={{ color: 'var(--muted)' }}>
                        {p.nameUr} · {p.sku}
                      </small>
                    </div>
                  </td>
                  <td>
                    <span className="chip">{dict.segments[p.segment]}</span>
                  </td>
                  <td>
                    {p.qtyOnHand} {p.unit}
                    {p.qtyOnHand <= p.lowStockAt ? (
                      <span className="chip warn" style={{ marginLeft: 6 }}>
                        Low
                      </span>
                    ) : null}
                  </td>
                  <td>{formatRs(p.qtyOnHand * p.costPrice)}</td>
                  <td style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
                    <Link className="btn btn-ghost" to={`/products/${p.id}`}>
                      {dict.view}
                    </Link>
                    <button type="button" className="btn btn-ghost" onClick={() => startEdit(p)}>
                      {dict.edit}
                    </button>
                    <button
                      type="button"
                      className="btn btn-danger-soft"
                      onClick={() => {
                        const res = deleteProduct(p.id);
                        setToast(res.ok ? dict.successDeleted : res.error);
                      }}
                    >
                      {dict.delete}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <Toast message={toast} onClose={() => setToast(null)} />
    </div>
  );
}
