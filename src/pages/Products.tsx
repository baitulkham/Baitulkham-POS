import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Toast } from '../components/Toast';
import { ConfirmDialog, EmptyState, Field, Modal, Money, PageHeader, SegmentChips } from '../components/ui';
import { useStore } from '../context/StoreContext';
import { productLabel, productTypeLabel } from '../lib/labels';
import type { Product, ProductType, Segment } from '../lib/types';

const empty = (lowStockAt = 5): Omit<Product, 'id'> => ({
  name: '',
  nameUr: '',
  sku: '',
  segment: 'PERFUME',
  type: 'TRADE_ITEM',
  unit: 'pcs',
  salePrice: 0,
  costPrice: 0,
  qtyOnHand: 0,
  lowStockAt,
  barcode: '',
  wholesalePrice: 0,
  sizeLabel: '',
  parentId: null,
});

export function Products() {
  const { dict, lang, state, formatRs, upsertProduct, deleteProduct } = useStore();
  const [segment, setSegment] = useState<Segment | 'ALL'>('ALL');
  const [form, setForm] = useState(empty());
  const [editId, setEditId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [query, setQuery] = useState('');
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [confirmSave, setConfirmSave] = useState(false);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [busy, setBusy] = useState(false);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = segment === 'ALL' ? state.products : state.products.filter((p) => p.segment === segment);
    return [...list]
      .filter((p) => !q || `${p.name} ${p.nameUr} ${p.sku} ${p.barcode ?? ''} ${p.sizeLabel ?? ''}`.toLowerCase().includes(q))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [state.products, segment, query]);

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
      barcode: p.barcode ?? '',
      wholesalePrice: p.wholesalePrice ?? 0,
      sizeLabel: p.sizeLabel ?? '',
      parentId: p.parentId ?? null,
    });
    setShowForm(true);
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (busy || !form.name.trim() || !form.sku.trim()) return;
    setConfirmSave(true);
  };

  const saveProduct = async () => {
    if (busy) return;
    setBusy(true);
    try {
      await upsertProduct(form, editId ?? undefined);
      setToast(dict.successSaved);
      setForm(empty());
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
        title={dict.products}
        actions={
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              setShowForm(true);
              setEditId(null);
              setForm(empty(state.settings?.defaultLowStockAt ?? 5));
            }}
          >
            {dict.addProduct}
          </button>
        }
      />

      <Field label={dict.search}>
        <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={dict.searchPlaceholder} />
      </Field>
      <SegmentChips value={segment} labels={dict.segments} allLabel={dict.all} onChange={setSegment} />

      <section className="panel">
        {filtered.length === 0 ? (
          <EmptyState message={dict.empty} />
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>{dict.item}</th>
                  <th>{dict.segment}</th>
                  <th>{dict.type}</th>
                  <th>{dict.onHand}</th>
                  <th>{dict.salePrice}</th>
                  <th>{dict.cost}</th>
                  <th>{dict.valuation}</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((p) => (
                  <tr key={p.id}>
                    <td>
                      <Link to={`/products/${p.id}`} style={{ fontWeight: 700, color: 'var(--brand)' }}>
                        {productLabel(p, lang)}
                      </Link>
                      <div>
                        <small style={{ color: 'var(--muted)' }}>
                          {lang === 'easy' ? p.name : p.nameUr} · {p.sku}
                          {p.sizeLabel ? ` · ${p.sizeLabel}` : ''}
                          {p.barcode ? ` · ${p.barcode}` : ''}
                        </small>
                      </div>
                    </td>
                    <td>
                      <span className="chip">{dict.segments[p.segment]}</span>
                    </td>
                    <td>{productTypeLabel(p.type, dict)}</td>
                    <td>
                      {p.qtyOnHand} {p.unit}
                      {p.qtyOnHand <= p.lowStockAt ? (
                        <span className="chip warn" style={{ marginInlineStart: 6 }}>
                          {dict.lowStock}
                        </span>
                      ) : null}
                    </td>
                    <td>{p.salePrice ? <Money value={formatRs(p.salePrice)} /> : '—'}</td>
                    <td>
                      <Money value={formatRs(p.costPrice)} />
                    </td>
                    <td>
                      <Money value={formatRs(p.qtyOnHand * p.costPrice)} />
                    </td>
                    <td style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
                      <Link className="btn btn-ghost" to={`/products/${p.id}`}>
                        {dict.view}
                      </Link>
                      <button type="button" className="btn btn-ghost" onClick={() => startEdit(p)}>
                        {dict.edit}
                      </button>
                      <button type="button" className="btn btn-danger-soft" onClick={() => setDeleteId(p.id)}>
                        {dict.delete}
                      </button>
                    </td>
                  </tr>
                ))}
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
            <button
              type="button"
              className="btn btn-ghost"
              disabled={busy}
              onClick={() => {
                setShowForm(false);
                setEditId(null);
              }}
            >
              {dict.cancel}
            </button>
            <button type="submit" form="product-form" className="btn btn-primary" disabled={busy}>
              {busy ? dict.loading : dict.save}
            </button>
          </>
        }
      >
        <form id="product-form" className="form-grid" onSubmit={submit}>
          <div className="form-2col">
            <Field label={dict.name}>
              <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
            </Field>
            <Field label={dict.nameUr}>
              <input value={form.nameUr} onChange={(e) => setForm({ ...form, nameUr: e.target.value })} />
            </Field>
            <Field label={dict.sku}>
              <input value={form.sku} onChange={(e) => setForm({ ...form, sku: e.target.value })} required />
            </Field>
            <Field label={dict.unit}>
              <input value={form.unit} onChange={(e) => setForm({ ...form, unit: e.target.value })} />
            </Field>
            <Field label={dict.segment}>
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
            </Field>
            <Field label={dict.type}>
              <select
                value={form.type}
                onChange={(e) => setForm({ ...form, type: e.target.value as ProductType })}
              >
                <option value="FINISHED">{dict.finishedGood}</option>
                <option value="RAW_MATERIAL">{dict.rawMaterial}</option>
                <option value="TRADE_ITEM">{dict.tradeItem}</option>
              </select>
            </Field>
            <Field label={dict.salePrice}>
              <input
                type="number"
                value={form.salePrice}
                onChange={(e) => setForm({ ...form, salePrice: Number(e.target.value) })}
              />
            </Field>
            <Field label={dict.cost} hint={editId ? dict.balanceLocked : undefined}>
              <input
                type="number"
                value={form.costPrice}
                disabled={Boolean(editId)}
                onChange={(e) => setForm({ ...form, costPrice: Number(e.target.value) })}
              />
            </Field>
            <Field label={dict.onHand} hint={editId ? dict.balanceLocked : undefined}>
              <input
                type="number"
                value={form.qtyOnHand}
                disabled={Boolean(editId)}
                onChange={(e) => setForm({ ...form, qtyOnHand: Number(e.target.value) })}
              />
            </Field>
            <Field label={dict.lowAt}>
              <input
                type="number"
                value={form.lowStockAt}
                onChange={(e) => setForm({ ...form, lowStockAt: Number(e.target.value) })}
              />
            </Field>
            <Field label={dict.barcode}>
              <input value={form.barcode ?? ''} onChange={(e) => setForm({ ...form, barcode: e.target.value })} />
            </Field>
            <Field label={dict.wholesalePrice}>
              <input
                type="number"
                value={form.wholesalePrice ?? 0}
                onChange={(e) => setForm({ ...form, wholesalePrice: Number(e.target.value) })}
              />
            </Field>
            <Field label={dict.sizeLabel}>
              <input
                list="size-labels"
                value={form.sizeLabel ?? ''}
                onChange={(e) => setForm({ ...form, sizeLabel: e.target.value })}
              />
              <datalist id="size-labels">
                <option value="3ml" />
                <option value="6ml" />
                <option value="12ml" />
              </datalist>
            </Field>
            <Field label={dict.parentFragrance}>
              <select
                value={form.parentId ?? ''}
                onChange={(e) => setForm({ ...form, parentId: e.target.value || null })}
              >
                <option value="">{dict.optional}</option>
                {state.products
                  .filter((p) => !p.parentId && p.id !== editId)
                  .map((p) => (
                    <option key={p.id} value={p.id}>
                      {productLabel(p, lang)}
                    </option>
                  ))}
              </select>
            </Field>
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
        onConfirm={() => void saveProduct()}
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
          void deleteProduct(deleteId)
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
