import type { Segment } from '../../lib/types';

export function SegmentChips({
  value,
  labels,
  allLabel,
  onChange,
}: {
  value: Segment | 'ALL';
  labels: Record<Segment, string>;
  allLabel: string;
  onChange: (next: Segment | 'ALL') => void;
}) {
  return (
    <div className="chip-row segment-chips">
      <button
        type="button"
        className={`btn ${value === 'ALL' ? 'btn-primary' : 'btn-ghost'}`}
        onClick={() => onChange('ALL')}
      >
        {allLabel}
      </button>
      {(Object.keys(labels) as Segment[]).map((segment) => (
        <button
          key={segment}
          type="button"
          className={`btn ${value === segment ? 'btn-primary' : 'btn-ghost'}`}
          onClick={() => onChange(segment)}
        >
          {labels[segment]}
        </button>
      ))}
    </div>
  );
}
