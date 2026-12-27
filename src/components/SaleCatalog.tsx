import { useMemo, useState } from 'react';
import { Plus, Search } from 'lucide-react';
import { EmptyState, Field, Modal, Money, SegmentChips } from './ui';
import { useStore } from '../context/StoreContext';
import { productLabel } from '../lib/labels';
import { catalogCards, findByBarcode, sizeRows, unitPriceOf } from '../lib/sale-catalog';
import type { Product, Segment } from '../lib/types';

export function SaleCatalog({
  products,
  wholesale,
  query,
  onQuery,
  segment,
  onSegment,
  ticketIds,
  compact,
  onAdd,
}: {
  products: Product[];
  wholesale: boolean;
  query: string;
  onQuery: (value: string) => void;
  segment: Segment | 'ALL';
  onSegment: (value: Segment | 'ALL') => void;
  ticketIds?: string[];
  compact?: boolean;
  onAdd: (productId: string) => void;
}) {
  const { dict, lang, formatRs } = useStore();
  const [sizeParent, setSizeParent] = useState<Product | null>(null);
  const cards = useMemo(
    () => catalogCards(products, query, segment),
    [products, query, segment],
  );
  const sizes = sizeParent ? sizeRows(sizeParent.id, products) : [];

  const pick = (product: Product) => {
    if (sizeRows(product.id, products).length > 0) {
      setSizeParent(product);
      return;
    }
    onAdd(product.id);
  };

  const onSearchKey = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key !== 'Enter') return;
    e.preventDefault();
    const hit = findByBarcode(query, products);
    if (hit) {
      onAdd(hit.id);
      onQuery('');
      return;
    }
    if (cards.length === 1) pick(cards[0]);
  };

  return (
    <>
      <Field label={dict.search}>
        <div className={compact ? 'sale-modal-search' : undefined} style={compact ? undefined : { position: 'relative' }}>
          <input
            value={query}
            onChange={(e) => onQuery(e.target.value)}
            onKeyDown={onSearchKey}
            placeholder={dict.scanBarcode}
            autoComplete="off"
          />
          <Search size={16} style={compact ? undefined : { position: 'absolute', right: 12, top: 14, opacity: 0.5 }} />
        </div>
      </Field>
      {!compact ? (
        <p className="page-sub">
          {cards.length} {dict.sellableItems}
        </p>
      ) : null}
      <SegmentChips value={segment} labels={dict.segments} allLabel={dict.all} onChange={onSegment} />
      {cards.length === 0 ? (
        <EmptyState message={dict.empty} />
      ) : (
        <div className="product-pick">
          {cards.map((p) => {
            const childSizes = sizeRows(p.id, products);
            const low = p.qtyOnHand <= p.lowStockAt;
            const inTicket = ticketIds?.includes(p.id);
            const price = unitPriceOf(p, wholesale);
            return (
              <button
                key={p.id}
                type="button"
                className={`product-tile${inTicket ? ' in-ticket' : ''}`}
                onClick={() => pick(p)}
              >
                <div className="panel-head" style={{ marginBottom: 0 }}>
                  <strong className={compact ? 'product-tile-name' : undefined}>
                    {productLabel(p, lang)}
                    {p.sizeLabel ? ` · ${p.sizeLabel}` : ''}
                  </strong>
                  <span className={`chip ${low ? 'warn' : 'good'}`}>
                    {dict.onHand} {p.qtyOnHand}
                  </span>
                </div>
                <small className={compact ? 'product-tile-meta' : undefined}>
                  {dict.segments[p.segment]}
                  {childSizes.length ? ` · ${childSizes.length} ${dict.sizeCount}` : ''}
                  {p.sizeLabel ? ` · ${p.sizeLabel}` : ''}
                </small>
                <div className={compact ? 'product-tile-foot' : 'panel-head'} style={compact ? undefined : { margin: '0.55rem 0 0' }}>
                  {childSizes.length ? (
                    <span className="page-sub">{dict.pickSize}</span>
                  ) : (
                    <Money value={formatRs(price)} />
                  )}
                  <span className={compact ? 'product-tile-add' : 'btn btn-ghost'} style={compact ? undefined : { minHeight: 32, padding: '0.25rem 0.6rem' }}>
                    <Plus size={14} /> {childSizes.length ? dict.pickSize : dict.add}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      )}

      <Modal
        open={Boolean(sizeParent)}
        title={dict.pickSize}
        subtitle={sizeParent ? productLabel(sizeParent, lang) : undefined}
        onClose={() => setSizeParent(null)}
        footer={
          <button type="button" className="btn btn-ghost" onClick={() => setSizeParent(null)}>
            {dict.cancel}
          </button>
        }
      >
        <div className="size-pick">
          {sizes.map((row) => (
            <button
              key={row.id}
              type="button"
              className="btn"
              onClick={() => {
                onAdd(row.id);
                setSizeParent(null);
              }}
            >
              <strong>{row.sizeLabel || productLabel(row, lang)}</strong>
              <span>
                {dict.onHand} {row.qtyOnHand} · {formatRs(unitPriceOf(row, wholesale))}
              </span>
            </button>
          ))}
        </div>
      </Modal>
    </>
  );
}
