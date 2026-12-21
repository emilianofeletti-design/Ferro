import { useEffect, useState } from 'react';

const MOBILE_UA_RE = /android|iphone|ipod|ipad|mobile|blackberry|iemobile|opera mini/i;

function computeIsMobileLayout(): boolean {
  if (typeof window === 'undefined') return false;

  // 1. Viewport width check (matches Tailwind lg breakpoint < 1024px)
  const narrowMq =
    typeof window.matchMedia === 'function'
      ? window.matchMedia('(max-width: 1023px)').matches
      : window.innerWidth < 1024;
  if (narrowMq || window.innerWidth < 1024) {
    return true;
  }

  // 2. Live DevTools F12 Device Emulation / Mobile UA + Touch Pointer check
  //    (handles Chrome F12 Device Toolbar even in wide Responsive or tablet/landscape modes
  //    without falsely triggering on touchscreen Windows/Mac laptops with desktop UAs).
  const coarsePointer =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(pointer: coarse)').matches;
  const noHover =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(hover: none)').matches;
  const ua = typeof navigator !== 'undefined' ? navigator.userAgent : '';
  const uaDataMobile = Boolean(
    (navigator as Navigator & { userAgentData?: { mobile?: boolean } }).userAgentData?.mobile
  );

  if (uaDataMobile) return true;
  if (coarsePointer && noHover) return true;
  if ((coarsePointer || noHover) && MOBILE_UA_RE.test(ua)) return true;

  return false;
}

export function useMobileLayout(): boolean {
  const [isMobile, setIsMobile] = useState<boolean>(() => computeIsMobileLayout());

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const update = () => {
      const next = computeIsMobileLayout();
      setIsMobile(next);
      document.documentElement.dataset.viewport = next ? 'mobile' : 'desktop';
    };

    update();

    const mqNarrow = window.matchMedia?.('(max-width: 1023px)');
    const mqCoarse = window.matchMedia?.('(pointer: coarse)');
    const mqHover = window.matchMedia?.('(hover: none)');

    mqNarrow?.addEventListener?.('change', update);
    mqCoarse?.addEventListener?.('change', update);
    mqHover?.addEventListener?.('change', update);
    window.addEventListener('resize', update);
    window.addEventListener('orientationchange', update);
    window.visualViewport?.addEventListener?.('resize', update);

    return () => {
      mqNarrow?.removeEventListener?.('change', update);
      mqCoarse?.removeEventListener?.('change', update);
      mqHover?.removeEventListener?.('change', update);
      window.removeEventListener('resize', update);
      window.removeEventListener('orientationchange', update);
      window.visualViewport?.removeEventListener?.('resize', update);
    };
  }, []);

  return isMobile;
}
