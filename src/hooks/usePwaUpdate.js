import { useCallback, useEffect, useRef, useState } from 'react';
import { registerSW } from 'virtual:pwa-register';

const UPDATE_CHECK_THROTTLE_MS = 60 * 1000;

export function usePwaUpdate() {
  const [needRefresh, setNeedRefresh] = useState(false);
  const updateSwRef = useRef(null);

  useEffect(() => {
    let cleanupVisibility = null;
    let cleanupControllerChange = null;
    let lastCheckAt = Date.now();
    let reloading = false;

    const hadController =
      typeof navigator !== 'undefined' &&
      'serviceWorker' in navigator &&
      Boolean(navigator.serviceWorker.controller);

    if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
      const handleControllerChange = () => {
        if (!hadController || reloading) return;
        reloading = true;
        window.location.reload();
      };
      navigator.serviceWorker.addEventListener('controllerchange', handleControllerChange);
      cleanupControllerChange = () => {
        navigator.serviceWorker.removeEventListener('controllerchange', handleControllerChange);
      };
    }

    try {
      updateSwRef.current = registerSW({
        immediate: true,
        onNeedRefresh() {
          setNeedRefresh(true);
        },
        onRegisteredSW(_swUrl, registration) {
          if (!registration) return;

          const checkForUpdate = () => {
            const now = Date.now();
            if (now - lastCheckAt < UPDATE_CHECK_THROTTLE_MS) return;
            lastCheckAt = now;
            registration.update().catch(() => {});
          };

          const handleVisibilityChange = () => {
            if (document.visibilityState === 'visible') {
              checkForUpdate();
            }
          };

          document.addEventListener('visibilitychange', handleVisibilityChange);
          cleanupVisibility = () => {
            document.removeEventListener('visibilitychange', handleVisibilityChange);
          };
        },
      });
    } catch {
      // ignore SW registration failure in unsupported environments
    }

    return () => {
      cleanupVisibility?.();
      cleanupControllerChange?.();
    };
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
