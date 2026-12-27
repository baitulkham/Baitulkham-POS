import { useEffect, useRef, useState } from 'react';
import { Modal } from './Modal';

export function ConfirmDialog({
  open,
  title,
  body,
  confirmLabel,
  cancelLabel,
  busyLabel,
  danger = false,
  busy = false,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  body: string;
  confirmLabel: string;
  cancelLabel: string;
  busyLabel?: string;
  danger?: boolean;
  busy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const [pending, setPending] = useState(false);
  const sawBusy = useRef(false);
  const locked = busy || pending;

  useEffect(() => {
    if (!open) {
      setPending(false);
      sawBusy.current = false;
      return;
    }
    if (busy) {
      sawBusy.current = true;
      return;
    }
    if (sawBusy.current) {
      setPending(false);
      sawBusy.current = false;
    }
  }, [open, busy]);

  return (
    <Modal
      open={open}
      title={title}
      onClose={locked ? () => undefined : onCancel}
      footer={
        <>
          <button type="button" className="btn btn-ghost" onClick={onCancel} disabled={locked}>
            {cancelLabel}
          </button>
          <button
            type="button"
            className={`btn ${danger ? 'btn-danger' : 'btn-primary'}`}
            disabled={locked}
            onClick={() => {
              if (locked) return;
              setPending(true);
              onConfirm();
            }}
          >
            {locked ? (busyLabel ?? confirmLabel) : confirmLabel}
          </button>
        </>
      }
    >
      <p className="confirm-copy">{body}</p>
    </Modal>
  );
}
