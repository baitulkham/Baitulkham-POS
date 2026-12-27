import { useRef, useState } from 'react';

export function useBusy() {
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);

  const run = async (fn: () => Promise<void>) => {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    try {
      await fn();
    } finally {
      lock.current = false;
      setBusy(false);
    }
  };

  return { busy, run };
}
