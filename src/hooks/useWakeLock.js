import { useCallback, useEffect, useRef, useState } from 'react';

export function useWakeLock(initialEnabled = false) {
  const supported =
    typeof navigator !== 'undefined' &&
    'wakeLock' in navigator &&
    typeof navigator.wakeLock?.request === 'function';

  const [enabled, setEnabled] = useState(Boolean(initialEnabled));
  const [active, setActive] = useState(false);
  const sentinelRef = useRef(null);

  const releaseWakeLock = useCallback(async () => {
    const current = sentinelRef.current;
    sentinelRef.current = null;
    setActive(false);
    if (current) {
      try {
        await current.release();
      } catch {
        // Ignore release errors when sentinel is already released
      }
    }
  }, []);

  const requestWakeLock = useCallback(async () => {
    if (!supported || typeof document === 'undefined' || document.visibilityState !== 'visible') {
      return;
    }
    if (sentinelRef.current && !sentinelRef.current.released) {
      setActive(true);
      return;
    }
    try {
      const sentinel = await navigator.wakeLock.request('screen');
      sentinelRef.current = sentinel;
      setActive(!sentinel.released);
      sentinel.addEventListener('release', () => {
        if (sentinelRef.current === sentinel) {
          sentinelRef.current = null;
          setActive(false);
        }
      });
    } catch {
      sentinelRef.current = null;
      setActive(false);
    }
  }, [supported]);

  useEffect(() => {
    if (!enabled || !supported) {
      releaseWakeLock();
      return undefined;
    }

    requestWakeLock();

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        requestWakeLock();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      releaseWakeLock();
    };
  }, [enabled, supported, requestWakeLock, releaseWakeLock]);

  const toggle = useCallback(() => {
    setEnabled((prev) => !prev);
  }, []);

  return {
    supported,
    active,
    enabled,
    setEnabled,
    toggle,
  };
}
