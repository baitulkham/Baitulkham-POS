import { useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';

export function useQueryFlag(key: string, onOpen: () => void) {
  const [params, setParams] = useSearchParams();
  const onOpenRef = useRef(onOpen);

  useEffect(() => {
    onOpenRef.current = onOpen;
  }, [onOpen]);

  useEffect(() => {
    if (params.get(key) !== '1') return;
    onOpenRef.current();
    const next = new URLSearchParams(params);
    next.delete(key);
    setParams(next, { replace: true });
  }, [key, params, setParams]);
}
