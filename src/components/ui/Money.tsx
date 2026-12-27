export function Money({
  value,
  className = '',
}: {
  value: string;
  className?: string;
}) {
  return (
    <span className={`money${className ? ` ${className}` : ''}`} dir="ltr">
      {value}
    </span>
  );
}
