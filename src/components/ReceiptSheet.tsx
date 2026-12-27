import { Money } from './ui';
import { BrandLogo } from './BrandLogo';
import { useStore } from '../context/StoreContext';
import { productLabel } from '../lib/labels';
import { invoiceLabel } from '../lib/receipt';
import { lineNet } from '../lib/sale-ticket';
import type { Sale } from '../lib/types';

export function ReceiptSheet({
  sale,
  kind = 'sale',
}: {
  sale: Sale;
  kind?: 'sale' | 'return';
}) {
  const { dict, lang, state, formatRs } = useStore();
  const settings = state.settings;
  const shopName =
    lang === 'easy'
      ? settings?.shopNameUr || settings?.shopName || dict.brandUr
      : settings?.shopName || dict.brand;
  const shopAlt =
    lang === 'easy'
      ? settings?.shopName || dict.brand
      : settings?.shopNameUr || dict.brandUr;
  const footer =
    lang === 'easy'
      ? settings?.invoiceFooterUr || settings?.invoiceFooter || ''
      : settings?.invoiceFooter || settings?.invoiceFooterUr || '';

  return (
    <div className="receipt-sheet" id="sale-receipt-print">
      {settings?.logoUrl ? (
        <img className="receipt-logo" src={settings.logoUrl} alt="" />
      ) : (
        <BrandLogo compact />
      )}
      <h3>{shopName}</h3>
      <p>{shopAlt}</p>
      {settings?.phone ? <p>{settings.phone}</p> : null}
      {settings?.address ? <p>{settings.address}</p> : null}
      <p>
        <strong>{kind === 'return' ? dict.saleReturn : dict.receipt}</strong>
      </p>
      <p>{invoiceLabel(sale, dict)}</p>
      <p>
        {sale.customerName} · {new Date(sale.date).toLocaleString('en-PK')}
      </p>
      {sale.wholesale ? <p>{dict.wholesaleBill}</p> : null}
      <table>
        <tbody>
          {sale.lines.map((line) => {
            const product = state.products.find((p) => p.id === line.productId);
            return (
              <tr key={`${line.productId}-${line.qty}`}>
                <td>
                  {productLabel(product, lang, dict.item)}
                  {product?.sizeLabel ? ` · ${product.sizeLabel}` : ''} × {line.qty}
                </td>
                <td>
                  <Money value={formatRs(lineNet(line))} />
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      {sale.discount ? (
        <p>
          {dict.discount}: <Money value={formatRs(sale.discount)} />
        </p>
      ) : null}
      <p>
        {dict.total}: <Money value={formatRs(sale.total)} />
      </p>
      <p>
        {dict.paidNow}: <Money value={formatRs(sale.paid)} />
      </p>
      <p>
        {dict.remaining}: <Money value={formatRs(Math.max(0, sale.total - sale.paid))} />
      </p>
      {footer ? <p>{footer}</p> : null}
    </div>
  );
}
