import { useEffect, useMemo, useState } from 'react';
import { Toast } from '../components/Toast';
import { EmptyState, Field, PageHeader } from '../components/ui';
import { useStore } from '../context/StoreContext';
import {
  createOnboardingRow,
  fetchOnboarding,
  saveOnboardingProduct,
  saveOnboardingRow,
} from '../lib/api';
import type { OnboardingRow, ProductType, Segment } from '../lib/types';

type Draft = OnboardingRow;

const TYPES: ProductType[] = ['RAW_MATERIAL', 'TRADE_ITEM', 'FINISHED'];
const SEGMENTS: Segment[] = ['PERFUME', 'RAW', 'CAPS', 'TASBEEH', 'ACCESSORY'];

function blankNumber(value: number | null) {
  return value == null ? '' : String(value);
}

function parseOptionalNumber(value: string): number | null {
  const trimmed = value.trim();
  if (!trimmed) return null;
  const n = Number(trimmed);
  return Number.isFinite(n) ? n : null;
}

function parseOptionalInt(value: string): number | null {
  const n = parseOptionalNumber(value);
  if (n == null) return null;
  return Number.isInteger(n) ? n : Math.round(n);
}

function readyToSave(row: Draft) {
  return Boolean(
    row.name.trim() &&
      row.nameUr.trim() &&
      row.sku.trim() &&
      row.type &&
      row.segment &&
      row.unit.trim() &&
      row.qtyOnHand != null &&
      row.costPrice != null &&
      row.salePrice != null,
  );
}

export function Onboarding() {
  const { dict } = useStore();
  const [rows, setRows] = useState<Draft[]>([]);
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState<'ALL' | 'PENDING' | 'SAVED'>('PENDING');
  const [typeFilter, setTypeFilter] = useState<ProductType | 'ALL'>('ALL');
  const [toast, setToast] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    void fetchOnboarding()
      .then((list) => {
        if (alive) setRows(list);
      })
      .catch((err) => {
        if (alive) setToast(err instanceof Error ? err.message : dict.apiError);
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [dict.onboardingEmpty]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rows.filter((row) => {
      if (status !== 'ALL' && row.status !== status) return false;
      if (typeFilter !== 'ALL' && row.type !== typeFilter) return false;
      if (!q) return true;
      return `${row.name} ${row.nameUr} ${row.sku} ${row.note}`.toLowerCase().includes(q);
    });
  }, [rows, query, status, typeFilter]);

  const patch = (id: string, next: Partial<Draft>) => {
    setRows((prev) => prev.map((row) => (row.id === id ? { ...row, ...next } : row)));
  };

  const replace = (row: Draft) => {
    setRows((prev) => prev.map((item) => (item.id === row.id ? row : item)));
  };

  const saveRow = async (row: Draft) => {
    if (busyId || row.status === 'SAVED') return;
    setBusyId(row.id);
    try {
      const saved = await saveOnboardingRow(row.id, row);
      replace(saved);
      setToast(dict.onboardingRowOk);
    } catch (err) {
      setToast(err instanceof Error ? err.message : dict.apiError);
    } finally {
      setBusyId(null);
    }
  };

  const saveProduct = async (row: Draft) => {
    if (busyId || row.status === 'SAVED') return;
    if (!readyToSave(row)) {
      setToast(dict.onboardingNeedFields);
      return;
    }
    setBusyId(row.id);
    try {
      const saved = await saveOnboardingProduct(row.id, row);
      replace(saved);
      setToast(dict.onboardingSavedOk);
    } catch (err) {
      setToast(err instanceof Error ? err.message : dict.apiError);
    } finally {
      setBusyId(null);
    }
  };

  const addRow = async () => {
    if (busyId) return;
    setBusyId('new');
    try {
      const row = await createOnboardingRow({
        name: '',
        nameUr: '',
        sku: '',
        segment: '',
        type: '',
        unit: '',
        note: '',
      });
      setRows((prev) => [...prev, row]);
      setStatus('PENDING');
    } catch (err) {
      setToast(err instanceof Error ? err.message : dict.apiError);
    } finally {
      setBusyId(null);
    }
  };

  const typeLabel = (type: ProductType) => {
    if (type === 'RAW_MATERIAL') return dict.rawMaterial;
    if (type === 'FINISHED') return dict.finishedGood;
    return dict.tradeItem;
  };

  return (
    <div>
      <PageHeader
        title={dict.onboarding}
        subtitle={dict.onboardingSub}
        actions={
          <button type="button" className="btn btn-primary" onClick={() => void addRow()} disabled={busyId === 'new'}>
            {dict.onboardingAddRow}
          </button>
        }
      />

      <div className="onboard-toolbar">
        <Field label={dict.search}>
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={dict.onboardingSearch} />
        </Field>
        <div className="onboard-filters">
          {(['PENDING', 'SAVED', 'ALL'] as const).map((key) => (
            <button
              key={key}
              type="button"
              className={`btn ${status === key ? 'btn-primary' : ''}`}
              onClick={() => setStatus(key)}
            >
              {key === 'PENDING' ? dict.onboardingPending : key === 'SAVED' ? dict.onboardingSaved : dict.onboardingAll}
            </button>
          ))}
          <button
            type="button"
            className={`btn ${typeFilter === 'ALL' ? 'btn-primary' : ''}`}
            onClick={() => setTypeFilter('ALL')}
          >
            {dict.all}
          </button>
          {TYPES.map((type) => (
            <button
              key={type}
              type="button"
              className={`btn ${typeFilter === type ? 'btn-primary' : ''}`}
              onClick={() => setTypeFilter(type)}
            >
              {typeLabel(type)}
            </button>
          ))}
        </div>
      </div>

      <section className="panel onboard-panel">
        {loading ? (
          <p className="muted">{dict.loading}</p>
        ) : visible.length === 0 ? (
          <EmptyState message={dict.onboardingEmpty} />
        ) : (
          <div className="table-wrap onboard-sheet">
            <table>
              <thead>
                <tr>
                  <th>#</th>
                  <th>{dict.onboardingPage}</th>
                  <th>{dict.englishName}</th>
                  <th>{dict.nameUr}</th>
                  <th>{dict.sku}</th>
                  <th>{dict.type}</th>
                  <th>{dict.segment}</th>
                  <th>{dict.unit}</th>
                  <th>{dict.sizeLabel}</th>
                  <th>{dict.qty}</th>
                  <th>{dict.cost}</th>
                  <th>{dict.salePrice}</th>
                  <th>{dict.wholesalePrice}</th>
                  <th>{dict.lowAt}</th>
                  <th>{dict.barcode}</th>
                  <th>{dict.onboardingNote}</th>
                  <th className="onboard-actions-cell"></th>
                </tr>
              </thead>
              <tbody>
                {visible.map((row) => {
                  const locked = row.status === 'SAVED';
                  return (
                    <tr key={row.id} className={row.uncertain ? 'onboard-uncertain' : locked ? 'onboard-saved' : ''}>
                      <td>{row.sortOrder}</td>
                      <td>{row.sourcePage || '—'}</td>
                      <td>
                        <input
                          value={row.name}
                          title={row.name}
                          disabled={locked}
                          onChange={(e) => patch(row.id, { name: e.target.value })}
                        />
                      </td>
                      <td>
                        <input
                          className="onboard-urdu"
                          value={row.nameUr}
                          title={row.nameUr}
                          disabled={locked}
                          dir="rtl"
                          onChange={(e) => patch(row.id, { nameUr: e.target.value })}
                        />
                      </td>
                      <td>
                        <input
                          value={row.sku}
                          disabled={locked}
                          onChange={(e) => patch(row.id, { sku: e.target.value })}
                        />
                      </td>
                      <td>
                        <select
                          value={row.type}
                          disabled={locked}
                          onChange={(e) => patch(row.id, { type: e.target.value as ProductType | '' })}
                        >
                          <option value="">{dict.onboardingChoose}</option>
                          {TYPES.map((type) => (
                            <option key={type} value={type}>
                              {typeLabel(type)}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td>
                        <select
                          value={row.segment}
                          disabled={locked}
                          onChange={(e) => patch(row.id, { segment: e.target.value as Segment | '' })}
                        >
                          <option value="">{dict.onboardingChoose}</option>
                          {SEGMENTS.map((segment) => (
                            <option key={segment} value={segment}>
                              {dict.segments[segment]}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td>
                        <input
                          value={row.unit}
                          disabled={locked}
                          onChange={(e) => patch(row.id, { unit: e.target.value })}
                        />
                      </td>
                      <td>
                        <input
                          value={row.sizeLabel}
                          disabled={locked}
                          onChange={(e) => patch(row.id, { sizeLabel: e.target.value })}
                        />
                      </td>
                      <td>
                        <input
                          inputMode="decimal"
                          value={blankNumber(row.qtyOnHand)}
                          disabled={locked}
                          onChange={(e) => patch(row.id, { qtyOnHand: parseOptionalNumber(e.target.value) })}
                        />
                      </td>
                      <td>
                        <input
                          inputMode="numeric"
                          value={blankNumber(row.costPrice)}
                          disabled={locked}
                          onChange={(e) => patch(row.id, { costPrice: parseOptionalInt(e.target.value) })}
                        />
                      </td>
                      <td>
                        <input
                          inputMode="numeric"
                          value={blankNumber(row.salePrice)}
                          disabled={locked}
                          onChange={(e) => patch(row.id, { salePrice: parseOptionalInt(e.target.value) })}
                        />
                      </td>
                      <td>
                        <input
                          inputMode="numeric"
                          value={blankNumber(row.wholesalePrice)}
                          disabled={locked}
                          onChange={(e) => patch(row.id, { wholesalePrice: parseOptionalInt(e.target.value) })}
                        />
                      </td>
                      <td>
                        <input
                          inputMode="decimal"
                          value={blankNumber(row.lowStockAt)}
                          disabled={locked}
                          onChange={(e) => patch(row.id, { lowStockAt: parseOptionalNumber(e.target.value) })}
                        />
                      </td>
                      <td>
                        <input
                          value={row.barcode}
                          disabled={locked}
                          onChange={(e) => patch(row.id, { barcode: e.target.value })}
                        />
                      </td>
                      <td>
                        <input
                          value={row.note}
                          title={row.note}
                          disabled={locked}
                          onChange={(e) => patch(row.id, { note: e.target.value, uncertain: false })}
                        />
                        {row.uncertain ? <span className="onboard-flag">{dict.onboardingConfirm}</span> : null}
                      </td>
                      <td className="onboard-actions-cell">
                        <div className="onboard-actions">
                          {locked ? (
                            <span className="muted">{dict.onboardingSaved}</span>
                          ) : (
                            <>
                              <button
                                type="button"
                                className="btn"
                                disabled={busyId === row.id}
                                onClick={() => void saveRow(row)}
                              >
                                {dict.onboardingSaveRow}
                              </button>
                              <button
                                type="button"
                                className="btn btn-primary"
                                disabled={busyId === row.id}
                                onClick={() => void saveProduct(row)}
                              >
                                {dict.onboardingSaveProduct}
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
      {toast ? <Toast message={toast} onClose={() => setToast(null)} /> : null}
    </div>
  );
}
