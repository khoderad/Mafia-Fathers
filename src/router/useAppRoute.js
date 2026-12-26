import { useCallback, useEffect, useState } from 'react';

export function resolveMapId(pathname = '/', search = '') {
  const cleanPath = String(pathname || '/').replace(/\/+$/, '') || '/';
  const params = new URLSearchParams(search || '');
  const queryMap = params.get('map');
  if (cleanPath === '/test-island' || cleanPath === '/map-v2' || queryMap === 'test-island') {
    return 'test-island';
  }
  return 'classic';
}

export function useAppRoute() {
  const [routeState, setRouteState] = useState(() => ({
    pathname: typeof window !== 'undefined' ? window.location.pathname : '/',
    search: typeof window !== 'undefined' ? window.location.search : '',
  }));

  useEffect(() => {
    const onPopState = () => {
      setRouteState({
        pathname: window.location.pathname,
        search: window.location.search,
      });
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigate = useCallback((nextPath) => {
    if (typeof window === 'undefined') return;
    const normalized = nextPath || '/';
    if (`${window.location.pathname}${window.location.search}` === normalized) return;
    window.history.pushState({}, '', normalized);
    setRouteState({
      pathname: window.location.pathname,
      search: window.location.search,
    });
  }, []);

  const mapId = resolveMapId(routeState.pathname, routeState.search);
  return {
    pathname: routeState.pathname,
    mapId,
    isTestIsland: mapId === 'test-island',
    navigate,
  };
}
