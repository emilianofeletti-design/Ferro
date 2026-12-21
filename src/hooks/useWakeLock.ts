import { useCallback, useEffect, useRef, useState } from 'react';

interface WakeLockSentinelLike {
  released: boolean;
  release: () => Promise<void>;
  addEventListener: (event: string, listener: () => void) => void;
}

/**
 * Keeps the device screen awake during active gym sessions via the Screen Wake Lock API.
 * Gracefully degrades when unsupported (e.g. older desktop browsers or iframes).
 */
export function useWakeLock(active: boolean) {
  const [supported, setSupported] = useState(false);
  const [enabled, setEnabled] = useState(true);
  const [isLocked, setIsLocked] = useState(false);
  const sentinelRef = useRef<WakeLockSentinelLike | null>(null);

  useEffect(() => {
    setSupported(
      typeof navigator !== 'undefined' &&
        'wakeLock' in navigator &&
        typeof (navigator as unknown as { wakeLock?: { request?: unknown } }).wakeLock?.request === 'function'
    );
  }, []);

  const releaseLock = useCallback(async () => {
    const sentinel = sentinelRef.current;
    sentinelRef.current = null;
    if (sentinel && !sentinel.released) {
      try {
        await sentinel.release();
      } catch {
        // Ignore release errors
      }
    }
    setIsLocked(false);
  }, []);

  const requestLock = useCallback(async () => {
    if (!supported || !active || !enabled) return;
    if (document.visibilityState !== 'visible') return;
    if (sentinelRef.current && !sentinelRef.current.released) return;
    try {
      const wl = (
        navigator as unknown as {
          wakeLock: { request: (type: 'screen') => Promise<WakeLockSentinelLike> };
        }
      ).wakeLock;
      const sentinel = await wl.request('screen');
      sentinelRef.current = sentinel;
      setIsLocked(true);
      sentinel.addEventListener('release', () => {
        if (sentinelRef.current === sentinel) {
          sentinelRef.current = null;
          setIsLocked(false);
        }
      });
    } catch {
      setIsLocked(false);
    }
  }, [active, enabled, supported]);

  useEffect(() => {
    if (active && enabled && supported) {
      requestLock();
    } else {
      releaseLock();
    }
    return () => {
      releaseLock();
    };
  }, [active, enabled, supported, requestLock, releaseLock]);

  useEffect(() => {
    if (!active || !enabled || !supported) return;
    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        requestLock();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, [active, enabled, supported, requestLock]);

  return {
    supported,
    enabled,
    isLocked,
    toggle: () => setEnabled((prev) => !prev),
  };
}
