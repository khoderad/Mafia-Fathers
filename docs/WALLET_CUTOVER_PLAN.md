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
