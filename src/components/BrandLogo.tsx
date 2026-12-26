export function BrandLogo({
  compact = false,
  light = false,
}: {
  compact?: boolean;
  light?: boolean;
}) {
  return (
    <div className={`brand-logo${compact ? ' compact' : ''}${light ? ' light' : ''}`}>
      <div className="brand-mark" aria-hidden>
        <svg viewBox="0 0 64 64" width="44" height="44">
          <defs>
            <linearGradient id="goldGrad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#f0d78c" />
              <stop offset="45%" stopColor="#c9a227" />
              <stop offset="100%" stopColor="#8a6a12" />
            </linearGradient>
          </defs>
          <circle cx="32" cy="32" r="30" fill="none" stroke="url(#goldGrad)" strokeWidth="2.2" />
          <path
            d="M32 12c-5.5 9-12 14.5-12 23a12 12 0 0 0 24 0c0-8.5-6.5-14-12-23Z"
            fill="url(#goldGrad)"
          />
          <ellipse cx="32" cy="48" rx="9" ry="3.2" fill="#c9a227" opacity="0.55" />
        </svg>
      </div>
      <div className="brand-text">
        <div className="brand-urdu" dir="rtl" lang="ur" style={{ fontFamily: "'Noto Nastaliq Urdu', Amiri, serif" }}>
          بیت الخم
        </div>
        <div className="brand-en">Bait Ul Kham</div>
        {!compact ? <div className="brand-tag">Perfume &amp; Islamic Goods</div> : null}
      </div>
    </div>
  );
}
