import { useCallback, useEffect, useRef, useState } from 'react';
import { registerSW } from 'virtual:pwa-register';

export function usePwaUpdate() {
  const [needRefresh, setNeedRefresh] = useState(false);
  const updateSwRef = useRef(null);

  useEffect(() => {
    try {
      updateSwRef.current = registerSW({
        onNeedRefresh() {
          setNeedRefresh(true);
        },
      });
    } catch {
      // ignore SW registration failure in unsupported environments
    }
  }, []);

  const updateServiceWorker = useCallback(() => {
    if (typeof updateSwRef.current === 'function') {
      updateSwRef.current(true);
    }
  }, []);

  const dismiss = useCallback(() => {
    setNeedRefresh(false);
  }, []);

  return {
    needRefresh,
    updateServiceWorker,
    dismiss,
  };
}
