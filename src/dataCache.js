const READ_ONLY_RPC = new Set([
  'get_player_economy_snapshot',
  'get_active_regular_job_wallet_v1',
  'get_part_time_jobs_wallet_v1',
  'admin_list_products_v1',
  'list_business_purchase_catalog_v1',
  'list_car_dealer_showcase_v1',
  'admin_verify_access_v1',
  'is_city_admin',
  'admin_get_dashboard_stats_v1',
  'admin_search_players_v1',
  'admin_get_economy_analytics_v1',
  'admin_get_game_logs_v1',
  'get_public_player_profile_v1',
  'get_family_panel_bundle_v1',
  'get_my_family_invites_v1',
  'list_mobile_contacts_v1',
  'get_mobile_bank_dashboard_v1',
  'lookup_player_by_account_v1',
  'list_market_listings_v1',
  'list_market_offers_for_me_v1',
  'get_crypto_dashboard_v1',
  'list_realtor_directory_v1',
  'get_family_pending_join_requests_v1',
  'list_families_directory_v1',
  'list_wealth_leaderboard_v1',
  'get_public_wealth_profile_v1',
  'get_taxi_directory_v1',
  'get_public_shop_directory_v1',
]);

const DEFAULT_MAX_AGE_MS = 60_000;
const DEFAULT_MAX_ENTRIES = 300;

function requestDetails(input, init) {
  const rawUrl = typeof input === 'string' || input instanceof URL ? String(input) : input.url;
  const url = new URL(rawUrl, globalThis.location?.origin || 'http://localhost');
  const method = String(init?.method || (typeof input !== 'string' && !(input instanceof URL) ? input.method : 'GET')).toUpperCase();
  const headers = new Headers(init?.headers || (typeof input !== 'string' && !(input instanceof URL) ? input.headers : undefined));
  const body = init?.body;
  const rpcMatch = url.pathname.match(/\/rest\/v1\/rpc\/([^/]+)$/);
  return { url, method, headers, body, rpcName: rpcMatch?.[1] || null };
}

function cacheKey({ url, headers, method, body }) {
  const varyHeaders = ['authorization', 'apikey', 'accept', 'accept-profile', 'content-profile', 'prefer', 'range'];
  const identity = varyHeaders.map((name) => `${name}:${headers.get(name) || ''}`).join('|');
  const bodyKey = method === 'POST' && typeof body === 'string' ? body : '';
  return `${method}:${url.toString()}: ${identity}:${bodyKey}`;
}

export function createDatabaseFetchCache(fetchImpl = globalThis.fetch, {
  maxAgeMs = DEFAULT_MAX_AGE_MS,
  maxEntries = DEFAULT_MAX_ENTRIES,
  now = () => Date.now(),
} = {}) {
  const entries = new Map();
  const inFlight = new Map();
  let generation = 0;

  function invalidate() {
    generation += 1;
    entries.clear();
    inFlight.clear();
  }

  function store(key, response) {
    if (entries.size >= maxEntries) {
      const oldestKey = entries.keys().next().value;
      if (oldestKey) entries.delete(oldestKey);
    }
    entries.set(key, { response: response.clone(), expiresAt: now() + maxAgeMs });
  }

  async function cachedFetch(input, init) {
    const details = requestDetails(input, init);
    const isRestRequest = details.url.pathname.includes('/rest/v1/');
    const isReadRpc = details.method === 'POST' && details.rpcName && READ_ONLY_RPC.has(details.rpcName);
    const isCacheableRead = isRestRequest && (details.method === 'GET' || isReadRpc);

    if (!isCacheableRead) {
      const response = await fetchImpl(input, init);
      const isWrite = ['POST', 'PATCH', 'PUT', 'DELETE'].includes(details.method);
      if (isRestRequest && response.ok && isWrite) invalidate();
      return response;
    }

    const key = cacheKey(details);
    const cached = entries.get(key);
    if (cached && cached.expiresAt > now()) return cached.response.clone();
    if (cached) entries.delete(key);

    const pending = inFlight.get(key);
    if (pending) return (await pending).clone();

    const requestGeneration = generation;
    const request = fetchImpl(input, init).then((response) => {
      if (response.ok && response.status !== 204 && requestGeneration === generation) {
        store(key, response);
      }
      return response;
    }).finally(() => {
      if (inFlight.get(key) === request) inFlight.delete(key);
    });

    inFlight.set(key, request);
    return (await request).clone();
  }

  return {
    fetch: cachedFetch,
    invalidate,
    clear: invalidate,
    get size() { return entries.size; },
  };
}

export const READ_ONLY_RPC_NAMES = Object.freeze([...READ_ONLY_RPC]);
