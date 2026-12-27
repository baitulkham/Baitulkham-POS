import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Toast } from '../components/Toast';
import { ConfirmDialog, EmptyState, Field, Modal, Money, PageHeader, SegmentChips } from '../components/ui';
import { useStore } from '../context/StoreContext';
import { batchSourceLabel, productLabel, stockDirLabel, stockReasonLabel } from '../lib/labels';
import type { Segment } from '../lib/types';

type AdjustReason = 'DAMAGED' | 'EXPIRED' | 'LOST' | 'COUNT';

export function Inventory() {
  const { dict, lang, state, formatRs, adjustStock, can } = useStore();
  const [segment, setSegment] = useState<Segment | 'ALL'>('ALL');
  const [toast, setToast] = useState<string | null>(null);
  const [tone, setTone] = useState<'success' | 'warn' | 'error'>('success');
  const [adjustOpen, setAdjustOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [productId, setProductId] = useState(state.products[0]?.id ?? '');
  const [direction, setDirection] = useState<'IN' | 'OUT'>('OUT');
  const [qty, setQty] = useState(1);
  const [reason, setReason] = useState<AdjustReason>('COUNT');
  const [note, setNote] = useState('');

  const canAdjust = can('products.write');
  const filtered = useMemo(() => {
    const list = segment === 'ALL' ? state.products : state.products.filter((p) => p.segment === segment);
    return [...list].sort((a, b) => a.segment.localeCompare(b.segment) || a.name.localeCompare(b.name));
  }, [state.products, segment]);

  const totalValue = filtered.reduce((a, p) => a + p.qtyOnHand * p.costPrice, 0);
  const selected = state.products.find((p) => p.id === productId);

  const notify = (message: string, nextTone: 'success' | 'warn' | 'error' = 'success') => {
    setTone(nextTone);
    setToast(message);
  };

  const saveAdjust = async () => {
    if (busy || !productId || qty <= 0) return;
    if (direction === 'OUT' && selected && selected.qtyOnHand < qty) {
      notify(`${productLabel(selected, lang)}: ${dict.stockShort} (${selected.qtyOnHand})`, 'error');
      return;
    }
    setBusy(true);
    try {
      await adjustStock({ productId, direction, qty, reason, note });
      notify(dict.successAdjust);
      setConfirmOpen(false);
      setAdjustOpen(false);
      setQty(1);
      setNote('');
    } catch (err) {
      notify(err instanceof Error ? err.message : dict.apiError, 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <PageHeader
        title={dict.inventory}
        subtitle={dict.inventorySub}
        actions={
          canAdjust ? (
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => {
                setProductId(filtered[0]?.id ?? state.products[0]?.id ?? '');
                setAdjustOpen(true);
              }}
            >
              {dict.stockAdjust}
            </button>
          ) : null
        }
      />

      <div className="dash-split" style={{ marginBottom: '1rem' }}>
        <SegmentChips value={segment} labels={dict.segments} allLabel={dict.all} onChange={setSegment} />
        <div className="kpi-card gold">
          <div className="label">{dict.inventoryValue}</div>
          <div className="value">
            <Money value={formatRs(totalValue)} />
          </div>
          <div className="page-sub">
            {filtered.filter((p) => p.qtyOnHand <= p.lowStockAt).length} {dict.lowStock}
          </div>
        </div>
      </div>

      <section className="panel">
        <div className="panel-head">
          <h3>{dict.stockOnHand}</h3>
          <span className="page-sub">{filtered.length}</span>
        </div>
        {filtered.length === 0 ? (
          <EmptyState message={dict.empty} />
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>{dict.item}</th>
                  <th>{dict.segment}</th>
                  <th>{dict.onHand}</th>
                  <th>{dict.cost}</th>
                  <th>{dict.salePrice}</th>
                  <th>{dict.valuation}</th>
                  <th>{dict.status}</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((p) => {
                  const low = p.qtyOnHand <= p.lowStockAt;
                  return (
                    <tr key={p.id}>
                      <td>
                        <Link to={`/products/${p.id}`} style={{ fontWeight: 700, color: 'var(--brand)' }}>
                          {productLabel(p, lang)}
                        </Link>
                        <div>
                          <small style={{ color: 'var(--muted)' }}>
                            {lang === 'easy' ? p.name : p.nameUr} · {p.sku}
                          </small>
                        </div>
                      </td>
                      <td>
                        <span className="chip">{dict.segments[p.segment]}</span>
                      </td>
                      <td>
                        {p.qtyOnHand} {p.unit}
                      </td>
                      <td>
                        <Money value={formatRs(p.costPrice)} />
                      </td>
                      <td>{p.salePrice ? <Money value={formatRs(p.salePrice)} /> : '—'}</td>
                      <td>
                        <Money value={formatRs(p.qtyOnHand * p.costPrice)} />
                      </td>
                      <td>
                        <span className={`chip ${low ? 'warn' : 'good'}`}>{low ? dict.lowStock : 'OK'}</span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <div className="dash-split" style={{ marginTop: '1rem' }}>
      <section className="panel">
        <h3>{dict.activeBatches}</h3>
        {state.batches.length === 0 ? (
          <EmptyState message={dict.empty} />
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>{dict.item}</th>
                  <th>{dict.source}</th>
                  <th>{dict.qty}</th>
                  <th>{dict.cost}</th>
                  <th>{dict.date}</th>
                </tr>
              </thead>
              <tbody>
                {state.batches
                  .filter((b) => b.qtyRemaining > 0)
                  .slice(0, 40)
                  .map((b) => {
                    const p = state.products.find((x) => x.id === b.productId);
                    const v = state.vendors.find((x) => x.id === b.vendorId);
                    return (
                      <tr key={b.id}>
                        <td>{productLabel(p, lang, '—')}</td>
                        <td>{v?.name ?? batchSourceLabel(b.source, dict)}</td>
                        <td>
                          {b.qtyRemaining} / {b.qtyReceived} {p?.unit}
                        </td>
                        <td>
                          <Money value={formatRs(b.unitCost)} />
                        </td>
                        <td>{new Date(b.receivedAt).toLocaleString('en-PK')}</td>
                      </tr>
                    );
                  })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="panel">
        <h3>{dict.stockMoves}</h3>
        {state.stockMoves.length === 0 ? (
          <EmptyState message={dict.empty} />
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>{dict.when}</th>
                  <th>{dict.item}</th>
                  <th>{dict.dir}</th>
                  <th>{dict.qty}</th>
                  <th>{dict.reason}</th>
                </tr>
              </thead>
              <tbody>
                {state.stockMoves.slice(0, 20).map((m) => {
                  const p = state.products.find((x) => x.id === m.productId);
                  return (
                    <tr key={m.id}>
                      <td>{new Date(m.date).toLocaleString('en-PK')}</td>
                      <td>{productLabel(p, lang, '—')}</td>
                      <td>
                        <span className={`chip ${m.direction === 'IN' ? 'good' : 'warn'}`}>
                          {stockDirLabel(m.direction, dict)}
                        </span>
                      </td>
                      <td>
                        {m.qty} {p?.unit}
                      </td>
                      <td>{stockReasonLabel(m.reason, dict)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
      </div>

      <Modal
        open={adjustOpen}
        title={dict.stockAdjust}
        onClose={() => {
          if (!busy) setAdjustOpen(false);
        }}
        footer={
          <>
            <button type="button" className="btn btn-ghost" onClick={() => setAdjustOpen(false)} disabled={busy}>
              {dict.cancel}
            </button>
            <button
              type="button"
              className="btn btn-primary"
              disabled={busy || !productId || qty <= 0}
              onClick={() => setConfirmOpen(true)}
            >
              {busy ? dict.loading : dict.save}
            </button>
          </>
        }
      >
        <div className="form-grid">
          <Field label={dict.item}>
            <select value={productId} onChange={(e) => setProductId(e.target.value)}>
              {state.products.map((p) => (
                <option key={p.id} value={p.id}>
                  {productLabel(p, lang)} · {p.qtyOnHand} {p.unit}
                </option>
              ))}
            </select>
          </Field>
          <Field label={dict.dir}>
            <select value={direction} onChange={(e) => setDirection(e.target.value as 'IN' | 'OUT')}>
              <option value="IN">{dict.increaseStock}</option>
              <option value="OUT">{dict.decreaseStock}</option>
            </select>
          </Field>
          <Field label={dict.qty}>
            <input type="number" min={0.001} step="0.001" value={qty} onChange={(e) => setQty(Number(e.target.value))} />
          </Field>
          <Field label={dict.adjustReason}>
            <select value={reason} onChange={(e) => setReason(e.target.value as AdjustReason)}>
              <option value="DAMAGED">{dict.reasonDamaged}</option>
              <option value="EXPIRED">{dict.reasonExpired}</option>
              <option value="LOST">{dict.reasonLost}</option>
              <option value="COUNT">{dict.reasonCount}</option>
            </select>
          </Field>
          <Field label={dict.note}>
            <input value={note} onChange={(e) => setNote(e.target.value)} placeholder={dict.optional} />
          </Field>
        </div>
      </Modal>

      <ConfirmDialog
        open={confirmOpen}
        title={dict.confirmAdjustTitle}
        body={dict.confirmAdjustBody}
        confirmLabel={dict.confirm}
        cancelLabel={dict.cancel}
        busyLabel={dict.loading}
        busy={busy}
        onCancel={() => {
          if (!busy) setConfirmOpen(false);
        }}
        onConfirm={() => void saveAdjust()}
      />

      <Toast message={toast} tone={tone} onClose={() => setToast(null)} />
    </div>
  );
}
