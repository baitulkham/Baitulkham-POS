import { useEffect } from 'react';

export function Toast({
  message,
  onClose,
  tone = 'success',
}: {
  message: string | null;
  onClose: () => void;
  tone?: 'success' | 'warn' | 'error';
}) {
  useEffect(() => {
    if (!message) return;
    const t = window.setTimeout(onClose, 3200);
    return () => window.clearTimeout(t);
  }, [message, onClose]);

  if (!message) return null;
  return (
    <div className={`toast toast-${tone}`} role="status">
      {message}
    </div>
  );
}
