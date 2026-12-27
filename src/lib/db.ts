export function isSameDay(iso: string, ref = new Date()) {
  const d = new Date(iso);
  return (
    d.getFullYear() === ref.getFullYear() &&
    d.getMonth() === ref.getMonth() &&
    d.getDate() === ref.getDate()
  );
}

export function formatRs(n: number) {
  return `Rs. ${Math.round(n).toLocaleString('en-PK')}`;
}
