# Nexora City — Database Security Audit

Audit date: 2026-12-08
Supabase project: `duxksyvxzbfuzpnbawai`
Repository: `khoderad/Mafia-Fathers`

Status: Initial hardening applied. A wallet/ledger foundation was added and verified, and anon EXECUTE was revoked from six authenticated-only RPCs. **The legacy game economy is not yet fully secured** because the browser still writes cash inside `game_saves.save_data`; this remains an open implementation task.

## Executive summary

The current project has a working Supabase foundation, including player profiles/saves, families, chat, job tasks, and residential property ownership. However, the current economy is not yet safe to extend with real player-to-player business transactions. The most important issue is that the browser client can write the complete player save JSON, including cash and career fields.

## Findings

### Critical — public table with RLS disabled

- Table: `public.residential_rent_claims`
- RLS: disabled
- Supabase Security Advisor reports this as `rls_disabled_in_public` / ERROR.
- The table stores per-user rent claim timestamps. Direct API access is currently not row-protected by RLS.
- Do not simply enable RLS without deciding the intended access policy: doing so with no applicable policies will block direct client access. The rent-claim RPC is SECURITY DEFINER and currently performs the claim itself; the client code calls the RPC rather than querying this table directly.

Recommended direction:
- Enable RLS.
- Prefer no direct client table access if the application does not need it; revoke direct table privileges from `anon` and `authenticated` as appropriate.
- Keep the rent-claim operation behind the authenticated RPC, with explicit `auth.uid()` checks.
- If direct owner reads are later required, add a narrowly scoped owner-only SELECT policy. Do not permit clients to update claim timestamps directly.

### Critical — client can overwrite authoritative game save fields

- Table: `public.game_saves`
- RLS policies restrict a player to their own row, but the policy allows that player to UPDATE the entire `save_data` JSON.
- In `src/App.jsx`, an effect builds `save_data` from browser state and calls `supabase.from('game_saves').upsert(...)`.
- The JSON contains economically and competitively sensitive fields such as `cash`, `career`, `secondaryCareer`, `crimeArrests`, and progression/state fields.
- This means row-level ownership alone does not stop a player from modifying their own cash or other protected values through a direct API request. It can also race with database RPCs that update cash, potentially overwriting a newer balance.

Recommended direction:
- Move authoritative values out of the client-writable save blob into dedicated database columns/tables (wallet/ledger, career/employment, property ownership, vehicle ownership, progression as appropriate).
- Make all money changes through server-side database functions that validate the actor, reason, amount, and related asset/case.
- Remove direct client UPDATE/UPSERT permission for authoritative fields. Preserve client writes only for explicitly non-authoritative preferences or UI state.
- Migrate existing saves carefully and test load/save compatibility before changing the frontend.

### High — SECURITY DEFINER RPCs callable by anon

Supabase Security Advisor reports six public-schema SECURITY DEFINER functions executable by `anon`:

- `claim_job_task(uuid)`
- `claim_residential_rent()`
- `complete_job_task(uuid)`
- `create_theft_alert(text,text,integer,integer)`
- `get_or_create_staff_task(text)`
- `is_city_admin()`

Several functions check `auth.uid()` and reject unauthenticated calls, but they should not be exposed to `anon` unnecessarily. Keep authenticated access where required by the client, revoke anon EXECUTE after confirming call sites and regression tests, and keep strict authorization checks inside each function. `is_city_admin()` is used by RLS policies and may need a separate internal-only design rather than a public RPC.

### High — SECURITY DEFINER functions need an allowlist review

There are 12 SECURITY DEFINER functions in the public schema. Several are intentionally called by signed-in clients (for example property purchase/sale and family management), but all must be reviewed for:
- `auth.uid()` checks before privileged work;
- fixed/safe `search_path`;
- ownership/role checks on every target record;
- row locking and concurrency safety;
- input bounds and idempotency for any future financial operation;
- least-privilege EXECUTE grants.

Do not indiscriminately revoke authenticated EXECUTE from functions used by the current game. Revoke only after checking client call sites and testing.

### Medium — leaked-password protection disabled

Supabase Auth Security Advisor reports leaked-password protection is disabled. Enable it in Auth password security settings after reviewing the project's sign-in requirements.

### Informational — private admin table has RLS but no policies

- Table: `private.city_admins`
- RLS is enabled and there are no direct policies.
- This can be intentional if access is only through a narrowly scoped SECURITY DEFINER helper such as `is_city_admin()`. Do not add broad public policies.

## Existing property/economy foundation

- `residential_buildings`: 25 records.
- `residential_units`: 500 records.
- `residential_units` currently stores `price`, `owner_id`, and `purchased_at`.
- `purchase_residential_unit(uuid)` checks ownership availability and cash, then debits cash in `game_saves` and assigns ownership.
- `sell_residential_unit(uuid)` currently returns the unit to the unowned pool and credits the seller using its stored price plus an existing trader bonus. This is not the newly approved 50% immediate liquidation rule or agency sale/commission flow.
- Daily rent is credited by `claim_residential_rent()` based on owned residential units.

## Approved remediation / implementation order

1. Design the authoritative wallet and transaction ledger; stop trusting client-submitted cash.
2. Define safe access for `residential_rent_claims`, then enable RLS and restrict direct table grants.
3. Review RPC grants; remove `anon` EXECUTE from functions not intended for unauthenticated callers, preserving required authenticated calls.
4. Harden and test property purchase, immediate liquidation, and rent claims against concurrent requests and replay.
5. Add commercial property conversion and enforce one active commercial office per player at the database layer.
6. Implement real-estate mandates and atomic 90/10 sale settlement.
7. Add taxi fleet/rent contracts, lawyer cases/fees, judge appointment, and gun-shop operations.

## Verification notes

- The project is active and database tools are reachable.
- The public schema currently has one table with RLS disabled: `residential_rent_claims`.
- All other public tables inspected have RLS enabled; no RLS-enabled public table was found without a policy.
- Security Advisor also reports the six anon-callable SECURITY DEFINER functions and disabled leaked-password protection.
- The audit was read-only. All remediation remains pending; no changes were applied.


## Remediation addendum — 2026-12-08

### Completed and verified: wallet/ledger foundation
- Added `public.player_wallets` and `public.wallet_transactions` with RLS enabled and owner-only SELECT access.
- Migrated the two existing save balances into wallets and verified the wallet balances match the legacy `game_saves.save_data.cash` values at migration time.
- Direct client writes to wallet and ledger tables are not granted.
- This is a foundation only: the live game still reads/writes legacy cash in `game_saves.save_data`, so wallet is not yet the live source of truth and client-side cash tampering is not fully fixed.

### Completed and verified: revoke anon EXECUTE from six RPCs
- Revoked EXECUTE from `anon` for the six functions listed above.
- Verified `anon_can_execute = false` and `authenticated_can_execute = true` for all six. Authenticated access was preserved for existing application flows.

### Completed and verified: RPC-only residential rent claims
- Confirmed `src/App.jsx` calls `supabase.rpc('claim_residential_rent')` and does not directly query `residential_rent_claims`.
- Inspected `claim_residential_rent()`: it is SECURITY DEFINER, owned by `postgres`, has an empty fixed search_path, requires non-null `auth.uid()`, and locks/updates only the row keyed by that authenticated user. It also calculates and credits rent to that user's game save.
- Enabled RLS on `public.residential_rent_claims` and revoked all table privileges from `PUBLIC`, `anon`, and `authenticated`.
- Verified RLS is enabled; anon/authenticated direct SELECT and authenticated INSERT privileges are false; authenticated EXECUTE on `claim_residential_rent()` remains true.
- A live authenticated end-to-end claim regression test was not run because no existing authenticated test session was available in this audit context.

### Remaining risks
- Legacy `game_saves.save_data.cash` remains client-writable. The economy is not yet fully server-authoritative.
- Twelve SECURITY DEFINER functions remain executable by authenticated users and still require individual call-site and function-body review.
- Leaked-password protection remains disabled and must be enabled in Supabase Auth settings.
- Inflation controls and the central versioned economy index are specified in `docs/JOBS_AND_URBAN_ECONOMY_SPEC.md` section 8 and tracked in GitHub issue #3; they are not yet implemented.


### Inflation foundation — completed and verified (2026-12-08)

Deployed the first secure database layer for the approved Nexora City inflation system:
- Created `public.city_inflation_settings` (single active row) and `public.city_inflation_history`.
- Both tables have RLS enabled. Authenticated players can read settings/history; direct client writes are denied. Anonymous access is denied.
- Created `public.admin_set_city_inflation(text,numeric,text)`. The RPC requires `auth.uid()`, checks `public.is_city_admin()` server-side, validates mode/rate, updates the singleton settings row under a row lock, and appends an audit/history row.
- Initial state is `disabled`, 0% monthly. Manual mode is supported by the database RPC. Automatic mode is deliberately rejected until its server-side calculation engine exists.
- Verified RLS, table grants, initial state, and function EXECUTE grants: anon cannot execute; authenticated can invoke the RPC, but the function enforces city-admin membership internally.
- The Security Advisor flags this SECURITY DEFINER RPC because authenticated users can call it. This is intentional and guarded by an internal administrator check; a live authenticated admin/non-admin integration test remains outstanding.

Inflation is not yet applied to any game prices or payouts, and the admin/bank UI has not yet been implemented.


### Automatic inflation engine and scheduler — deployed (2026-12-08)

- Created monthly result table `public.city_inflation_periods` and private traded-price feed table `public.city_price_observations`. Both have RLS enabled and no client table privileges.
- Created server-only `record_city_price_observation(text,numeric,numeric,uuid)`; direct EXECUTE is revoked from PUBLIC, anon and authenticated.
- Created admin-only `admin_configure_city_inflation_engine(jsonb)`, validating all required numeric configuration fields and enforcing min/max ordering and positive minimum data thresholds. No numeric defaults are silently assumed.
- Created server-only `run_city_inflation_period()` and scheduled it with pg_cron for 00:00 UTC on the first of each month. It evaluates the previous completed month, records one period outcome, and uses a primary key on period_start plus last-period guard to prevent duplicate processing.
- Formula inputs: signed net wallet issuance/sinks, gross wallet transaction volume divided by current money supply, and quantity-weighted traded-price index change compared with the prior month. Output is bounded by admin-configured floor/ceiling and max monthly movement.
- Added `wallet_ledger_authoritative=false` as a hard server-side gate. Automatic mode cannot be activated or calculate rates until all gameplay cash flows are migrated away from client-writable legacy cash. Current ledger has only two opening-balance rows and zero real transaction rows; traded-price observation table is empty.
- Added Root Admin configuration UI. Verified pg_cron job, table RLS/grants, server-only scheduler access and safe-mode run. No player balances were changed.
- Remaining: migrate every cash flow to server-authoritative wallets; emit ledger and price observations from each relevant transaction; complete authenticated admin/non-admin integration tests; then enable the ledger gate and allow automatic mode.


### Follow-up integrity controls (2026-12-08)
- Added a database check constraint enforcing positive inflow amounts and negative expense/sink amounts in `wallet_transactions`; opening balances remain positive and are excluded from the issuance sum.
- Changed the automatic traded-price index to compare the same item keys across adjacent months and quantity-weight their percentage changes, reducing product-mix bias.
- Corrected the admin mode RPC so Disabled / Fixed always remains selectable even when configured Manual/Automatic minimum rate is above zero.
- UI selected-state styling now persists through hover and keyboard focus.


## Follow-up implementation inventory — 2026-12-08

### Confirmed remaining client-authoritative cash paths
A fresh source scan of `src/App.jsx` found 25 `setCash(...)` call sites, including hydration/reconciliation and 19 gameplay mutation paths. The gameplay paths cover:
- offline salary accrual and recurring salary;
- residential purchase and sale UI reconciliation;
- passive business income;
- land purchase, construction, business acquisition and resale;
- territory operation cost/reward and defense rewards;
- family battle cost/reward;
- territory reinforcement, building upgrades, crew recruitment and training;
- crime fines/rewards and mission rewards;
- specialty-task reward display.

The autosave effect still writes the complete `save_data` JSON from browser state, including `cash`. Existing server RPCs for residential purchase/sale, rent claims and job-task completion also still mutate `game_saves.save_data.cash` rather than the wallet ledger. Therefore, the wallet ledger remains a foundation only and must not be marked authoritative.

### Migration guardrails
- Do not set `wallet_ledger_authoritative=true` until every listed mutation is server-authoritative and browser autosave cannot overwrite protected economic state.
- Migrate complete gameplay flows vertically: validate prerequisites and ownership on the server, lock affected rows, apply balance changes and ledger rows atomically, and enforce idempotency/replay protection.
- Keep the existing UI compatible during migration, but never maintain two competing cash sources after a flow is migrated.
- Run authenticated integration tests for both successful and rejected transactions before enabling each flow.

### Current implementation update
- The Bank inflation chart now reads only `city_inflation_periods` rows with `status='applied'`, ordered by `period_start`. It no longer presents admin setting-change events as monthly economic observations.
- Empty history remains an explicit empty state until actual applied monthly snapshots exist.
- This is a source-code commit only; no APK build was requested or initiated for this change.


## Database hardening follow-up — 2026-12-08

### Anonymous access removed from game saves
- The `anon` role previously had table-level privileges on `public.game_saves` (including SELECT/INSERT/UPDATE/DELETE), even though no anonymous RLS policy granted row access.
- Applied database migration `revoke_anon_access_to_game_saves` to revoke all table privileges from `anon`.
- Verified `information_schema.role_table_grants` returns zero `anon` grants for `public.game_saves`.
- RLS remains enabled. Authenticated players retain the existing owner-scoped policies and privileges.

### Wallet migration preflight — do not switch source of truth yet
- Compared every existing wallet balance against the corresponding legacy `game_saves.save_data.cash`.
- At least one existing account is inconsistent: wallet ledger balance 1,880 versus legacy saved cash 9,353 (difference 7,473). Another checked account matched at 1,000,000.
- This confirms that enabling wallet authority or migrating payouts before reconciliation would risk changing player balances. No balances or ledger rows were modified.
- Keep `city_inflation_settings.wallet_ledger_authoritative=false`.
- Required next step: a controlled reconciliation plan using the currently authoritative legacy save snapshot, explicit adjustment ledger entries, and a reviewed per-account difference report. Only after reconciliation should individual server-authoritative gameplay flows be switched to wallet-backed settlement.

### Advisor review
- Security Advisor still reports 14 authenticated-callable SECURITY DEFINER RPCs. These are existing application RPCs; each requires function-body authorization review and must not be blindly revoked because the frontend calls several of them.
- Existing informational RLS-without-policy findings include private/internal tables and the deliberately RPC-only rent claims table. Do not add broad policies to silence these findings.
- Leaked-password protection remains disabled and is an outstanding Auth configuration recommendation.


## Wallet reconciliation snapshot — 2026-12-08 (read-only)

A fresh aggregate comparison was run after the access-control migration:
- Game saves: 2; wallets: 2.
- Saves without wallets: 0; wallets without saves: 0.
- Accounts with a balance mismatch: 1.
- The mismatched account currently has legacy saved cash 9,386 and wallet balance 1,880 (legacy minus wallet: +7,506). This differs from the earlier snapshot, where legacy cash was 9,353 (+7,473); the legacy save is still being updated by the live client.
- Wallet ledger contains exactly two rows total, both `opening_balance`; no gameplay income/expense ledger entries exist yet.
- Current frontend source still loads cash from `game_saves.save_data.cash` and autosaves the full `save_data` JSON, including cash, via authenticated client upsert. Gameplay cash changes remain client-side in multiple systems.
- The database initialization trigger only runs AFTER INSERT on `game_saves`; it does not synchronize wallet balances on the existing-row UPSERT/UPDATE path.

### Reconciliation decision
No balance mutation or wallet migration was performed. The live legacy cash is still the application's active balance source and changes over time, while the wallet ledger has no transaction history to explain the difference. A safe cutover requires a maintenance/locking window or an atomic server-side migration that snapshots the latest legacy balance, writes a clearly identified reconciliation ledger entry, and switches the application to wallet-backed reads/writes together. Do not copy a one-off preview value into the wallet while the client continues saving legacy cash.


## Financial RPC review — 2026-12-08

Reviewed the active SECURITY DEFINER financial RPC bodies:
- `purchase_residential_unit(uuid)` locks the unit and the player's `game_saves` row, checks ownership/availability and legacy cash, then deducts the price and transfers ownership atomically. It does not update `player_wallets` or `wallet_transactions`.
- `sell_residential_unit(uuid)` locks the unit and save, verifies ownership, computes the resale bonus, credits legacy cash and releases the unit atomically. It does not update the wallet ledger.
- `claim_residential_rent()` locks the player's rent-claim row and credits legacy cash. It does not update the wallet ledger.
- `complete_job_task(uuid)` locks the task and updates the target player's legacy save for fines/arrest outcomes. It returns the task reward for the client to credit locally; the reward itself is not recorded in the wallet ledger.
- `claim_job_task(uuid)` validates/claims the task but does not settle money.

### Migration order decision
These flows currently have useful server-side validation and row locking, but they all use legacy save cash. Do not partially switch just one RPC to debit/credit the wallet while the UI and other flows continue using legacy cash. First reconcile the starting balances under a controlled cutover, then migrate each complete earn/spend flow and its UI refresh together. Keep the inflation automatic-engine gate disabled until all economic flows are ledger-backed.


### Reconciliation recheck — latest live snapshot (2026-12-08)
- Re-ran a per-account FULL OUTER JOIN between `player_wallets` and `game_saves`; both tables still contain two corresponding accounts with no orphan rows.
- The matching account remains 1,000,000 vs 1,000,000.
- The mismatched account now reads legacy cash 9,443 vs wallet 1,880 (legacy minus wallet: +7,563). This is a further increase from the prior recorded 9,386 snapshot (+7,506), confirming the legacy save can change between read-only checks.
- Inspected that account's ledger: it has exactly one `opening_balance` row for 1,880 and no income/expense/reconciliation entries.
- Rechecked the frontend source; it still loads and autosaves the legacy save object, so this is not a stable cutover snapshot.
- No balance, ledger row, migration, or frontend code was changed in this recheck. Do not write the observed +7,563 as an adjustment: it is only a transient difference while the legacy source remains live.
- Next safe action is to implement a server-side maintenance/cutover transaction that locks the affected save and wallet rows, snapshots the final legacy balance, records a clearly typed reconciliation ledger entry, and moves the client to wallet reads/writes as one coordinated release. Until then keep the authoritative-wallet inflation gate false.


## Wallet cutover plan documented — 2026-12-08
- Added `docs/WALLET_CUTOVER_PLAN.md` with a staged, atomic migration sequence and explicit safety gates.
- The first vertical slice is residential purchase/sale/rent, because those database functions already validate ownership and lock related rows but still settle against legacy cash.
- The plan requires frontend autosave to stop accepting browser-supplied cash before cutover, a controlled maintenance lock, row-locked final legacy snapshots, explicit reconciliation ledger entries, and all-or-nothing wallet activation.
- This is documentation only. No database migration, balance mutation, wallet-authority change, inflation-gate change, APK build, or deployment was performed.


## Wallet-backed residential RPC foundation — 2026-12-08
- Applied migration `prepare_wallet_backed_residential_economy_v1`.
- Added private migration-control singleton defaulting to `legacy`, private request replay records, a per-user wallet idempotency index, and new wallet-backed residential purchase/sale/rent RPCs.
- New RPCs require the migration state to be `wallet`; current state was verified as `legacy`, so these endpoints are intentionally not active for gameplay.
- Verified SECURITY DEFINER, empty search_path, authenticated EXECUTE granted and anon EXECUTE denied for all three new RPCs.
- No balances, ledger rows, property ownership, rent claims, inflation settings, or frontend paths were changed. Authenticated E2E tests and concurrent idempotency rechecks remain pending.


### Wallet property RPC concurrency hardening — 2026-12-08
- Applied migration `harden_wallet_property_rpc_replay_locks` with post-lock idempotency rechecks for property purchase/sale (after unit lock) and rent claims (after per-player claim lock).
- Re-verified the three functions include post-lock rechecks; authenticated EXECUTE remains granted and anon EXECUTE remains denied.
- Authenticated E2E/concurrency tests are still pending; migration control remains `legacy` and the wallet RPCs are not live gameplay paths.


### Phase 0 safe save/snapshot RPCs — 2026-12-08
- Applied migration `add_wallet_cutover_snapshot_and_safe_save_rpc`.
- Added authenticated `get_player_economy_snapshot()` and `save_player_non_economic_state(jsonb)`. Both require `auth.uid()`, use empty search_path, and revoke EXECUTE from PUBLIC/anon.
- The save RPC rejects a supplied `cash` field, requires an object payload, caps payload size at 64 KiB, locks the caller's save row and preserves the existing database cash value.
- Verified both functions are SECURITY DEFINER, auth-checked, anon EXECUTE=false and authenticated EXECUTE=true. Current economy migration mode remains `legacy`.
- Security Advisor now includes these intentionally callable authenticated SECURITY DEFINER RPCs in its lint findings; their scope is limited to the caller's own save/snapshot. No blanket revocation was made.
- Not connected to the frontend: replacing current autosave before migrating all 19 cash mutation paths would stop cash changes from persisting. No player save, balance, ledger row, or gameplay behavior changed.


## Career payroll hardening — 2026-12-08

Applied migrations `prepare_server_authoritative_career_payroll_v1` and `harden_career_confirmation_null_input`.

- Added private `player_career_state`, backfilled for the two existing game saves; no client table grants or policies were added.
- Added wallet-mode-gated, idempotent career confirmation and salary-claim RPCs. The database derives salary from the stored career (municipal 220/hour, bank 320/hour, police 380/hour), limits each claim to 24 accrued hours, locks the career and wallet rows, and commits the wallet credit, ledger event, payroll clock, and replay record atomically.
- The career confirmation RPC enforces the stored criminal-record restriction and jail state; null/invalid career IDs are rejected.
- Updated the safe save RPC to preserve cash and protected career/payroll/jail mirror fields from the database in wallet mode.
- Updated `src/App.jsx` in commit `77a776ff9db5dc9e62c6b6a86be9a89f48ee88e1` to use wallet snapshot hydration, safe autosave, server career confirmation, and server salary claims only when economy mode is `wallet`. The current mode is still `legacy`, so this branch is not active in live gameplay.
- Verified mode `legacy`, two career-state rows, two wallets, two ledger rows, zero replay rows, and wallet total 1,001,880. Verified authenticated EXECUTE true and anon EXECUTE false for payroll/safe-save RPCs; functions use empty search_path.
- No player balance, wallet ledger row, legacy cash, inflation setting, or wallet-authority gate was changed. Authenticated E2E and concurrency tests remain pending. No successful build/deployment is claimed while CI checks remain in progress.


### Wallet-mode direct-save guard — 2026-12-08
- Applied migration `guard_game_save_wallet_fields_in_wallet_mode`.
- Added a trigger that blocks direct authenticated/anonymous changes to legacy cash and protected career/payroll/jail mirror fields once economy mode is `wallet`; the trusted SECURITY DEFINER RPCs remain the intended write path.
- Verified the trigger exists. Migration mode remains `legacy`, so current legacy gameplay writes are unaffected.
- No balances or ledger rows changed. This guard is a cutover safety barrier, not evidence that all remaining cash flows are migrated.


## Passive business and territory income slice — 2026-12-08

Applied migrations `prepare_wallet_backed_passive_income_v1` and `fix_passive_income_fractional_accrual`.
- Added private server-owned `player_passive_income_state`, backfilled for two existing saves from the prior income timestamp.
- Added authenticated-only, wallet-mode-gated `claim_passive_income_wallet_v1(uuid)`. It locks the player's save, accrual clock and wallet; calculates passive hourly income from stored buildings and controlled territories in SQL; atomically credits wallet and a positive ledger row; and stores an idempotent replay response.
- Preserves fractional time until a full unit is payable and caps each offline claim at 8 hours. The clock advances only after a positive payout.
- Safe save RPC now preserves buildings, territories and income timestamp in wallet mode; direct-save trigger blocks client changes to those fields in wallet mode.
- Frontend commits `3960a6aac7314c90a579842ce5bae3f29a154374` and `918b9567b789de985849adf141ea9f92437ecc8b` route passive income through the server only in wallet mode; legacy behavior remains unchanged.
- Verified mode `legacy`; 2 passive clocks, 2 wallets, 2 ledger rows, 0 replay rows; wallet total remains 1,001,880. Function has empty search_path, authenticated EXECUTE true, anon EXECUTE false, and row locks.
- No balance, ledger row, asset ownership, legacy cash or inflation setting changed. No authenticated payout test was run because wallet mode remains legacy. Do not enable wallet mode until all building/land/territory acquisition, sale, upgrade and control changes are server-authoritative.
- Android build workflow was queued for the latest commit; no successful build or deployment is claimed.


## Server-authoritative land and property mutations — 2026-12-08

Applied Supabase migration `prepare_wallet_backed_property_asset_mutations_v1`.

- Added `mutate_property_wallet_v1(text,integer,integer,text,uuid)`, gated on economy mode `wallet`, authenticated-only, SECURITY DEFINER with empty search_path, and idempotent through `wallet_economy_requests`.
- Server-side actions now cover land purchase (3,000), construction of the four standard building types using server-defined prices (Nightclub 4,500; Garage 4,000; Safehouse 3,500; Warehouse 5,000), property sale using the existing 55% + level resale formula (minimum 500), and building upgrades (level × 2,500).
- The RPC locks the player's save and wallet, checks ownership/availability and sufficient funds, and atomically updates the wallet, signed ledger entry, building array and land-plot array.
- Updated `save_player_non_economic_state` and the direct-save trigger so wallet mode preserves/blocks browser writes to both `buildings` and `landPlots`.
- Frontend commit: `f0827060be0ca46d302de841d2704701b3cdddbc`. Land purchase, standard construction, property sale and upgrades route through the RPC only in wallet mode; legacy mode retains the old path.
- Market-catalog business acquisition is intentionally not enabled in wallet mode yet: its Respect requirement still depends on client-managed Respect progression. It will be migrated after Respect rewards and progression become server-authoritative.

### Verification and safety
- Verified RPC is SECURITY DEFINER, empty search_path, authenticated EXECUTE true, anon EXECUTE false.
- Verified safe-save function and direct-save trigger both protect `landPlots`.
- Economy mode remains `legacy`; 2 wallets, 2 ledger rows, 0 replay rows; wallet total remains 1,001,880. No player balances, assets, legacy cash or inflation settings were changed.
- Authenticated gameplay/concurrency tests have not been run because wallet mode remains legacy. GitHub Actions build and Cloudflare Pages checks were in progress at last inspection; no successful build or deployment is claimed.
- Territory control/defense operations and market business catalog purchase remain to be migrated before wallet cutover.


## Server-owned Respect and market business purchases — 2026-12-08

Applied migrations:
- `add_server_owned_respect_and_market_business_purchase_v1`
- `expose_server_owned_respect_in_player_economy_snapshot`

Database:
- Added private `player_progression_state` with a non-negative server-owned Respect balance; backfilled both existing player saves without changing their balances.
- Updated `mutate_property_wallet_v1` to read Respect from this private table, award the existing +10 Respect for a property upgrade atomically, and support market business purchases using server-defined catalog values and Respect requirements.
- Market catalog values match the current game: Laundromat 6,500 / 190 per hour / 10 Respect; Jewelry Workshop 14,000 / 420 / 30; Motor Company 18,000 / 520 / 45; Tailor House 26,000 / 760 / 65; Private Bank 65,000 / 1,800 / 100.
- The server checks an owned empty plot, required Respect, and wallet funds; then writes the business asset, plot state, wallet balance, ledger row and idempotent response in one transaction.
- Updated safe-save and direct-save protection so Respect is preserved from the private progression state and browser writes to the Respect mirror are blocked in wallet mode. Economy snapshot now returns server-owned Respect when wallet mode is active.

Frontend commit: `8b2c0d5e82da830036eb025f41bfc2e2417b225e`. Wallet-mode login hydrates Respect from the server snapshot; market business purchase and property-upgrade UI now use the server response.

Verification: 2 progression rows; total Respect 298 (backfilled as-is); 2 wallets; 2 ledger rows; 0 replay rows. Economy mode remains `legacy`; no balances, assets or Respect values were modified by this implementation. New RPCs are SECURITY DEFINER with empty search_path, authenticated EXECUTE true and anon EXECUTE false. No authenticated gameplay/concurrency test has been run because wallet mode remains legacy. Market/Respect reward sources from jobs, crime, territory and family battles are still client-driven and must be migrated before wallet cutover; do not enable wallet mode yet.
