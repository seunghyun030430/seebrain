import { useEffect, useState } from 'react';
import { useIsMobile } from '../hooks/useIsMobile';

/**
 * 저폴리(low-poly) 렌더 모드.  GPU/메모리 부담이 큰 자산 (트랙토그래피
 * 12k+ 라인 인스턴스, 미래 dense voxel overlay 등) 을 자동으로 절반 정도로
 * 깎는다.  현재 사용처: [`TractBundles`](../components/canvas/TractBundles.tsx)
 * 의 `instanceCount` 절반.
 *
 * 활성 조건:
 *   1. 모바일 (`useIsMobile`, 760px 미만 viewport)
 *   2. URL 쿼리 `?lowpoly=1` (데스크톱 디버그·SwiftShader 환경 강제)
 *
 * 모바일 자동 활성은 안전한 기본값.  데스크톱에서 강제로 켜고 싶으면 쿼리.
 * 둘 다 false 면 풀 폴리.
 */
export function useLowPoly(): boolean {
  const isMobile = useIsMobile();
  const [forced, setForced] = useState(() => readQueryFlag());

  // 쿼리 파라미터가 바뀌는 일은 거의 없지만 (SPA 내 라우팅 등) 안전하게 추적.
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handler = () => setForced(readQueryFlag());
    window.addEventListener('popstate', handler);
    window.addEventListener('hashchange', handler);
    return () => {
      window.removeEventListener('popstate', handler);
      window.removeEventListener('hashchange', handler);
    };
  }, []);

  return isMobile || forced;
}

function readQueryFlag(): boolean {
  if (typeof window === 'undefined') return false;
  const v = new URLSearchParams(window.location.search).get('lowpoly');
  return v === '1' || v === 'true';
}
