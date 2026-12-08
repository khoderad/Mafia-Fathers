# Nexora City — Wallet Cutover Plan

Date: 2026-12-08
Supabase project: `duxksyvxzbfuzpnbawai`
Repository: `khoderad/Mafia-Fathers`

## Current verified state

- `player_wallets` and `wallet_transactions` exist, have RLS enabled, and client-side direct writes are not part of the supported design.
- There are currently two player saves and two wallets; no orphan rows were found in the latest comparison.
- One account matches at 1,000,000.
- One account currently has legacy cash 9,443 and wallet balance 1,880, a transient difference of +7,563. Earlier read-only snapshots differed because the browser continues updating the legacy save.
- The mismatched account has only its 1,880 opening-balance ledger row. No gameplay or reconciliation entries exist.
- `src/App.jsx` loads cash from `game_saves.save_data.cash` and autosaves the complete `save_data` JSON, including cash.
- The current frontend contains multiple local cash mutation paths (salary, passive income, property/land/business operations, territory and family operations, crime and task rewards, fines, upgrades, recruitment and training).
- Existing database operations `purchase_residential_unit`, `sell_residential_unit`, and `claim_residential_rent` validate and lock relevant rows, but still mutate legacy save cash.
- The automatic inflation engine remains correctly gated by `wallet_ledger_authoritative=false`.

## Safety decision

Do not copy the latest observed delta into the wallet. It is not a stable migration value while the legacy save remains writable. Do not migrate only one financial RPC to the wallet while other paths continue to use legacy cash. Do not set `wallet_ledger_authoritative=true`.

## Required cutover sequence

### Phase 0 — prepare and test (no live balance changes)

1. Add a server-side economy migration state with explicit states such as `legacy`, `cutover_locked`, and `wallet`.
2. Add a server-side maintenance/cutover guard checked by every cash-changing RPC and by the save-write path.
3. Update the frontend so the cash field is no longer accepted from browser autosave. Non-economic save fields must be merged server-side without replacing wallet cash.
4. Update hydration to read the wallet balance from a trusted read path, not from the legacy JSON.
5. Add authenticated integration tests for owner access, non-owner access, replay, concurrent requests, insufficient funds, and save/autosave races.
6. Verify all 19 gameplay cash mutation flows have been migrated or explicitly disabled before enabling wallet mode.

### Phase 1 — atomic cutover

Run only after the new frontend is ready and a controlled maintenance window is active:

1. Set migration state to `cutover_locked` and reject all cash mutations and legacy cash writes.
2. Lock the relevant `game_saves` and `player_wallets` rows in a consistent order.
3. Read the final legacy cash snapshot under the lock.
4. Insert an explicit `adjustment` or dedicated `reconciliation` ledger row with the exact delta from the current wallet balance. Record the previous wallet balance, final legacy balance, migration version, and timestamp in metadata.
5. Set wallet balance to the final legacy cash snapshot in the same database transaction.
6. Set migration state to `wallet` only after all account rows reconcile and ledger invariants pass.
7. Commit the transaction; if any account fails validation, roll back the entire cutover.
8. Keep the legacy JSON cash value read-only/ignored for compatibility until a later cleanup release.

### Phase 2 — migrate complete financial flows

Recommended order:

1. Residential purchase + sale + rent as one coherent property-economy slice.
2. Salary and offline salary accrual.
3. Job-task rewards and police fines.
4. Land purchase, construction, business purchase/resale, and passive business income.
5. Territory and family operation costs/rewards.
6. Crime rewards/fines and specialty mission rewards.
7. Recruitment, training, and upgrades.

Each flow must validate all prerequisites server-side, lock affected rows, atomically update wallet + ledger + related game state, and enforce idempotency/replay protection. The browser may display results but must not calculate or submit authoritative reward amounts.

### Phase 3 — enable economy metrics

- Record trusted price observations only from completed, wallet-settled transactions.
- Verify every cash path produces exactly one ledger event.
- Verify the ledger covers all money supply changes and sinks.
- Only then set `wallet_ledger_authoritative=true` through a guarded administrative process and unlock automatic inflation.

## First implementation slice: residential property

The current property RPCs already lock the unit and player save, which is a useful starting point. Before changing their settlement code:

- Make wallet row locking and legacy save locking consistent.
- Return the authoritative post-transaction wallet balance from each RPC.
- Record a unique transaction key per property operation.
- Keep property ownership change and wallet ledger entry in the same transaction.
- Emit a price observation only for a genuine completed player-to-player trade; do not treat a system-pool sale or rent as a market price observation without an approved index rule.
- Remove local `setCash` arithmetic from the corresponding UI handlers; refresh cash from the RPC response or trusted wallet read.

## Explicit non-actions in this planning step

This document does not reconcile balances, change wallet authority, change any player balance, alter inflation settings, or deploy an APK. Those actions remain blocked until the complete cutover path and frontend compatibility are ready.


## Phase 0 implementation — wallet-backed residential RPCs prepared (2026-12-08)

Applied Supabase migration `prepare_wallet_backed_residential_economy_v1`.

### Added database foundation
- Added private singleton `economy_migration_control`, initialized to `legacy`. Only trusted server/service-role access is granted to the control table; anon/authenticated have no table grants or policies.
- Added private `wallet_economy_requests` for per-user request replay records, including zero-value rent claims.
- Added unique per-user wallet ledger idempotency index for non-null idempotency keys.
- Added wallet-backed v1 RPCs for residential purchase, sale and rent. They validate authenticated identity, require migration mode `wallet`, lock relevant rows, update wallet + ledger + property/claim state in one transaction, and persist the response for retries.
- RPC execute is granted to authenticated only; anon/public execute is revoked. All three are SECURITY DEFINER with an empty search_path.

### Verification
- Migration applied successfully.
- The migration control row is still `legacy`; the new wallet RPCs therefore reject execution with `WALLET_MODE_NOT_ACTIVE` after authentication checks. They are not active gameplay paths.
- Verified all three functions are SECURITY DEFINER, authenticated EXECUTE is true, anon EXECUTE is false.
- No player balances, wallet ledger rows, property ownership, or rent claims were changed by this migration.

### Important limitations / next work
- Frontend is not yet calling these v1 RPCs; existing legacy property RPCs and browser autosave remain unchanged.
- Authenticated end-to-end tests (owner/non-owner, replay, concurrency, insufficient funds) remain pending; do not activate wallet mode before those tests and full-flow frontend migration.
- Add post-lock idempotency rechecks for concurrent identical request IDs before production activation.
- Add a trusted admin/service-only cutover procedure to move the control state after a reviewed, atomic per-account reconciliation.
- Do not set `city_inflation_settings.wallet_ledger_authoritative=true`.


### Concurrency hardening follow-up — 2026-12-08
- Applied migration `harden_wallet_property_rpc_replay_locks`.
- Added post-lock idempotency rechecks to purchase and sale after locking the property row, and to rent after locking the per-player rent-claim row. This ensures concurrent retries with the same request UUID return the committed first response instead of attempting a second settlement.
- Re-verified all three functions contain the post-lock recheck, authenticated EXECUTE is granted, and anon EXECUTE is denied.
- Authenticated concurrency tests are still pending. Migration mode remains `legacy`; the new RPCs are not active gameplay paths.


### Phase 0 — safe save/snapshot RPCs prepared (2026-12-08)
Applied Supabase migration `add_wallet_cutover_snapshot_and_safe_save_rpc`.

- Added `get_player_economy_snapshot()`: authenticated, owner-scoped read of migration mode, that player's wallet balance, and their legacy cash snapshot.
- Added `save_player_non_economic_state(jsonb)`: locks the caller's own save row, rejects any payload containing a `cash` key, enforces an object payload and 64 KiB size ceiling, and preserves the database's existing cash value while replacing the non-economic JSON state.
- Both functions are SECURITY DEFINER with empty search_path, require `auth.uid()`, revoke EXECUTE from PUBLIC/anon, and grant EXECUTE only to authenticated.
- Verified both function definitions, auth checks, grants, and current migration mode (`legacy`).
- Supabase Security Advisor reports the expected authenticated SECURITY DEFINER lint for these RPCs; this is intentional only because both functions are narrowly scoped to the caller's own save and validate `auth.uid()`. The private control table and request table remain RLS-enabled with no public policies or grants.

**Not wired into the live frontend yet.** The current game still uses browser-side cash mutation and legacy autosave. Switching autosave to a cash-preserving function before every earning/spending path is migrated would silently stop cash progress from persisting. Therefore no frontend save path was changed, no player state or balances were changed, and wallet mode remains disabled. Next: move all 19 client cash mutation paths into server-authoritative transactions, then switch hydration/autosave and run authenticated tests as one coordinated release.


### Current App.jsx cash-path inventory — 2026-12-08
A fresh read of the current default-branch `src/App.jsx` found 23 `setCash` call sites (including hydration and local UI mirrors). They group into these economic paths that must be migrated or deliberately disabled before wallet mode:

- **Property:** apartment purchase/sale (existing legacy RPCs plus local balance mirrors), land purchase, construction, business purchase and resale.
- **Recurring credits:** offline salary catch-up, periodic salary, passive business/territory income accrual.
- **Territory/family:** territory operation cost/reward, successful defense bonus, family battle cost/reward, fortification cost, property upgrade cost, recruitment cost and member training cost.
- **Jobs/crime:** ordinary job reward, crime fine/reward, police dispatch reward and specialty duty reward.
- **State hydration/reconciliation:** loading legacy cash and refreshing the local value after a police task is completed elsewhere.

This is a source inventory, not proof that each flow is already secured. The exact call-site count may change as the frontend evolves; audit the current branch again immediately before the cutover. The most important correctness constraint is that no browser-derived balance or reward amount becomes authoritative.
