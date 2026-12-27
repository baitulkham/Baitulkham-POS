import { useStore } from '../context/StoreContext';

export function BrandLogo({
  compact = false,
  light = false,
}: {
  compact?: boolean;
  light?: boolean;
}) {
  const { dict, state } = useStore();
  const size = compact ? 42 : 88;
  const logo = state.settings?.logoUrl || '/logo.png';
  const nameUr = state.settings?.shopNameUr || dict.brandUr;
  const nameEn = state.settings?.shopName || dict.brand;
  return (
    <div className={`brand-logo${compact ? ' compact' : ''}${light ? ' light' : ''}`}>
      <div className="brand-mark" aria-hidden>
        <img src={logo} alt="" width={size} height={size} />
      </div>
      <div className="brand-text">
        <div className="brand-urdu" dir="rtl" lang="ur" style={{ fontFamily: "'Noto Nastaliq Urdu', Amiri, serif" }}>
          {nameUr}
        </div>
        <div className="brand-en">{nameEn}</div>
        {!compact ? <div className="brand-tag">{dict.brandSub}</div> : null}
      </div>
    </div>
  );
}
