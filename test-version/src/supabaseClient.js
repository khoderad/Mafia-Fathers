import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabasePublishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
const hasSupabaseConfig = Boolean(supabaseUrl && supabasePublishableKey);

const readOnlyRpcs = new Set([
  'get_player_economy_snapshot',
  'get_player_crime_state_wallet_v1',
  'get_active_regular_job_wallet_v1',
]);

const blockedResult = () => {
  const result = Promise.resolve({ data: null, error: { message: 'This landscape preview is read-only.' } });
  const chain = new Proxy({}, {
    get(_target, property) {
      if (property === 'then') return result.then.bind(result);
      if (property === 'catch') return result.catch.bind(result);
      if (property === 'finally') return result.finally.bind(result);
      return () => chain;
    },
  });
  return chain;
};

function protectQuery(query) {
  return new Proxy(query, {
    get(target, property) {
      if (['insert', 'update', 'upsert', 'delete'].includes(property)) return () => blockedResult();
      const value = Reflect.get(target, property, target);
      if (typeof value !== 'function') return value;
      if (property === 'then' || property === 'catch' || property === 'finally') return value.bind(target);
      return (...args) => {
        const next = value.apply(target, args);
        return next && typeof next === 'object' ? protectQuery(next) : next;
      };
    },
  });
}

export const supabase = hasSupabaseConfig
  ? (() => {
      const client = createClient(supabaseUrl, supabasePublishableKey, {
        auth: { autoRefreshToken: true, persistSession: true, detectSessionInUrl: true },
      });
      return new Proxy(client, {
        get(target, property) {
          if (property === 'from') return (table) => protectQuery(target.from(table));
          if (property === 'rpc') return (name, args) => readOnlyRpcs.has(name)
            ? target.rpc(name, args)
            : blockedResult();
          const value = Reflect.get(target, property, target);
          return typeof value === 'function' ? value.bind(target) : value;
        },
      });
    })()
  : null;
