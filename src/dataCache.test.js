import test from 'node:test';
import assert from 'node:assert/strict';
import { createDatabaseFetchCache } from './dataCache.js';

function response(value, status = 200) {
  return new Response(JSON.stringify(value), {
    status,
    headers: { 'content-type': 'application/json' },
  });
}

test('reuses successful GET responses until invalidated', async () => {
  let calls = 0;
  const cache = createDatabaseFetchCache(async () => response({ call: ++calls }));
  const url = 'https://example.supabase.co/rest/v1/profiles?select=id';
  assert.deepEqual(await (await cache.fetch(url)).json(), { call: 1 });
  assert.deepEqual(await (await cache.fetch(url)).json(), { call: 1 });
  assert.equal(calls, 1);
  cache.invalidate();
  assert.deepEqual(await (await cache.fetch(url)).json(), { call: 2 });
});

test('caches only explicitly allowlisted read RPCs', async () => {
  let calls = 0;
  const cache = createDatabaseFetchCache(async () => response({ call: ++calls }));
  const url = 'https://example.supabase.co/rest/v1/rpc/get_player_economy_snapshot';
  const init = { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' };
  await cache.fetch(url, init);
  await cache.fetch(url, init);
  assert.equal(calls, 1);

  const writeUrl = 'https://example.supabase.co/rest/v1/rpc/bank_transfer_by_account_v1';
  await cache.fetch(writeUrl, init);
  assert.equal(calls, 2);
});

test('successful database writes invalidate cached reads', async () => {
  let calls = 0;
  const cache = createDatabaseFetchCache(async () => response({ call: ++calls }));
  const readUrl = 'https://example.supabase.co/rest/v1/player_wallets?select=balance';
  await cache.fetch(readUrl);
  await cache.fetch(readUrl, { method: 'PATCH', body: JSON.stringify({ balance: 10 }) });
  await cache.fetch(readUrl);
  assert.equal(calls, 3);
});

test('separates cached responses by authenticated user', async () => {
  let calls = 0;
  const cache = createDatabaseFetchCache(async () => response({ call: ++calls }));
  const url = 'https://example.supabase.co/rest/v1/profiles?select=id';
  await cache.fetch(url, { headers: { Authorization: 'Bearer user-a' } });
  await cache.fetch(url, { headers: { Authorization: 'Bearer user-b' } });
  assert.equal(calls, 2);
});

test('expires entries as a safety fallback', async () => {
  let time = 0;
  let calls = 0;
  const cache = createDatabaseFetchCache(async () => response({ call: ++calls }), {
    maxAgeMs: 100,
    now: () => time,
  });
  const url = 'https://example.supabase.co/rest/v1/profiles?select=id';
  await cache.fetch(url);
  time = 101;
  await cache.fetch(url);
  assert.equal(calls, 2);
});

test('does not cache failed responses', async () => {
  let calls = 0;
  const cache = createDatabaseFetchCache(async () => response({ call: ++calls }, 500));
  const url = 'https://example.supabase.co/rest/v1/profiles?select=id';
  await cache.fetch(url);
  await cache.fetch(url);
  assert.equal(calls, 2);
});

test('HEAD count requests do not invalidate cached reads', async () => {
  let calls = 0;
  const cache = createDatabaseFetchCache(async () => response({ call: ++calls }));
  const readUrl = 'https://example.supabase.co/rest/v1/profiles?select=id';
  await cache.fetch(readUrl);
  await cache.fetch('https://example.supabase.co/rest/v1/player_wallets?select=id', { method: 'HEAD' });
  await cache.fetch(readUrl);
  assert.equal(calls, 2);
});

test('a read started before invalidation cannot repopulate stale cache', async () => {
  let resolveRead;
  let calls = 0;
  const cache = createDatabaseFetchCache((url, init) => {
    if (!init?.method || init.method === 'GET') {
      calls += 1;
      if (calls === 1) return new Promise((resolve) => { resolveRead = resolve; });
    }
    return Promise.resolve(response({ call: calls }));
  });
  const url = 'https://example.supabase.co/rest/v1/profiles?select=id';
  const pending = cache.fetch(url);
  await Promise.resolve();
  await cache.fetch('https://example.supabase.co/rest/v1/profiles?id=eq.1', { method: 'PATCH' });
  resolveRead(response({ call: 1 }));
  await pending;
  await cache.fetch(url);
  assert.equal(calls, 2);
});
