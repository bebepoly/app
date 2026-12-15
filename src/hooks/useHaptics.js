import { useCallback, useState } from 'react';

const HAPTICS_STORAGE_KEY = 'bebepoly_haptics';

function loadHapticsEnabled() {
  try {
    const raw = globalThis.localStorage?.getItem(HAPTICS_STORAGE_KEY);
    if (raw === null) return true;
    return raw !== 'false';
  } catch {
    return true;
  }
}

function saveHapticsEnabled(value) {
  try {
    globalThis.localStorage?.setItem(HAPTICS_STORAGE_KEY, value ? 'true' : 'false');
  } catch {
    // ignore storage errors
  }
}

export function useHaptics() {
  const supported =
    typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function';

  const [enabled, setEnabledState] = useState(() => loadHapticsEnabled());

  const setEnabled = useCallback((nextValue) => {
    const resolved = Boolean(nextValue);
    setEnabledState(resolved);
    saveHapticsEnabled(resolved);
  }, []);

  const toggle = useCallback(() => {
    setEnabledState((prev) => {
      const next = !prev;
      saveHapticsEnabled(next);
      return next;
    });
  }, []);

  const vibrate = useCallback(
    (pattern) => {
      if (!enabled || !supported) return;
      try {
        navigator.vibrate(pattern);
      } catch {
        // ignore vibration failures in restricted contexts
      }
    },
    [enabled, supported]
  );

  const tap = useCallback(() => vibrate(10), [vibrate]);
  const confirm = useCallback(() => vibrate([12, 24, 16]), [vibrate]);
  const penalty = useCallback(() => vibrate([35, 30, 50]), [vibrate]);
  const celebrate = useCallback(() => vibrate([20, 30, 20, 30, 45]), [vibrate]);

  return {
    supported,
    enabled,
    setEnabled,
    toggle,
    tap,
    confirm,
    penalty,
    celebrate,
  };
}
