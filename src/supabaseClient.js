import { createClient } from '@supabase/supabase-js';
import { createDatabaseFetchCache } from './dataCache.js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabasePublishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
const hasSupabaseConfig = Boolean(supabaseUrl && supabasePublishableKey);

// The standalone landscape preview is deliberately backend-free. It must not
// borrow production Supabase settings or send test interactions to production.
const databaseCache = createDatabaseFetchCache(globalThis.fetch.bind(globalThis));

export const supabase = hasSupabaseConfig
  ? createClient(supabaseUrl, supabasePublishableKey, {
      auth: {
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: true,
      },
      global: {
        fetch: databaseCache.fetch,
      },
    })
  : null;

// Any successful write invalidates the shared read cache in dataCache.js.
// Realtime also invalidates cached reads when another player changes a row.
// The short expiry is a safety net for tables not enabled in the Realtime publication.
if (supabase) {
  supabase.auth.onAuthStateChange(() => {
    databaseCache.invalidate();
  });

  supabase
    .channel('nexora-database-cache-invalidation')
    .on('postgres_changes', { event: '*', schema: 'public', table: '*' }, () => {
      databaseCache.invalidate();
    })
    .subscribe();
}

export function invalidateDatabaseCache() {
  databaseCache.invalidate();
}
