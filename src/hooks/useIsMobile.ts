import { useEffect, useState } from 'react';

/**
 * Viewport-width based mobile detection. Updates on resize + orientation
 * change. Chose 760px because iPad mini portrait (~768) comfortably fits
 * the desktop sidebar and we'd rather not switch layouts there.
 */
export const MOBILE_BREAKPOINT = 760;

export function useIsMobile(): boolean {
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== 'undefined'
      ? window.innerWidth < MOBILE_BREAKPOINT
      : false,
  );

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia(`(max-width: ${MOBILE_BREAKPOINT - 1}px)`);
    const handler = (e: MediaQueryListEvent | MediaQueryList) =>
      setIsMobile(e.matches);
    handler(mq);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  return isMobile;
}
