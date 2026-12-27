import type { ReactNode } from 'react';

export function SummaryStrip({
  items,
}: {
  items: { label: string; value: ReactNode }[];
}) {
  return (
    <div className="summary-box">
      {items.map((item) => (
        <div key={item.label}>
          <div className="k">{item.label}</div>
          <div className="v">{item.value}</div>
        </div>
      ))}
    </div>
  );
}
