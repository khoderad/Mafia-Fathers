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


## Phase 2 implementation — server-authoritative career payroll prepared (2026-12-08)

Applied Supabase migrations:
- `prepare_server_authoritative_career_payroll_v1`
- `harden_career_confirmation_null_input`

### Database changes
- Added private `player_career_state` with career, rank, secondary career, criminal-record flag, jail end time, and next salary time. Existing two player saves were backfilled into two rows.
- Added `confirm_player_career_wallet_v1(text,text,uuid)`: career choice is checked server-side, criminal-record restrictions are enforced from the private career state, and the career state plus save mirror are updated atomically. The operation is gated on economy mode `wallet` and idempotent by request UUID.
- Added `claim_career_salary_wallet_v1(uuid)`: salary rates are selected by the database from the authoritative career state (municipal 220/hour, bank 320/hour, police 380/hour); elapsed full hours are capped at 24 per claim; wallet balance, ledger row, payroll clock, and replay response are committed in one transaction.
- Hardened null career input validation.
- Updated `save_player_non_economic_state(jsonb)`: in wallet mode it preserves cash and protected career/payroll/jail fields from the database instead of accepting browser replacements.
- All new/updated SECURITY DEFINER functions use an empty search_path, require `auth.uid()`, allow authenticated EXECUTE only, and deny anon/PUBLIC EXECUTE.

### Frontend wiring committed
Commit: `77a776ff9db5dc9e62c6b6a86be9a89f48ee88e1` (`src/App.jsx`).
- Reads the economy snapshot at login and hydrates cash from wallet balance only when mode is `wallet`.
- Uses wallet-backed rent claim and safe non-economic autosave in wallet mode.
- Career confirmation and hourly salary claims call the new server RPCs in wallet mode.
- Legacy mode retains its existing behavior; the new wallet path is conditional and is not active while the database mode is `legacy`.

### Verification and safety
- Migration mode remains `legacy`.
- Verified two career-state rows, two wallets, two ledger rows, zero wallet request/replay rows, and wallet total `1,001,880`.
- Verified both payroll RPCs are SECURITY DEFINER with empty search_path, authenticated EXECUTE true, anon EXECUTE false.
- No wallet balance, ledger row, or player save cash was changed by these migrations. No inflation authority setting was changed.
- Authenticated end-to-end testing (including career eligibility, jail edge cases, concurrent/replayed payroll claims, and wallet-mode frontend behavior) is still pending. Do not enable wallet mode yet.
- GitHub Actions `build-apk` and Cloudflare Pages checks were still in progress when last inspected; no successful build or deployment is claimed here.

### Remaining economy work before cutover
- Migrate passive business and territory income to server-side accrual.
- Migrate ordinary/specialty job rewards and police fines.
- Migrate land, construction, business, territory, family, crime, recruitment, training, and upgrade flows.
- Complete authenticated E2E and concurrency tests, then perform the reviewed atomic balance reconciliation and only then switch mode.


### Wallet-mode direct-save guard — 2026-12-08
- Applied migration `guard_game_save_wallet_fields_in_wallet_mode`.
- Added a trigger that blocks direct authenticated/anonymous changes to legacy cash and protected career/payroll/jail mirror fields once economy mode is `wallet`; the trusted SECURITY DEFINER RPCs remain the intended write path.
- Verified the trigger exists. Migration mode remains `legacy`, so current legacy gameplay writes are unaffected.
- No balances or ledger rows changed. This guard is a cutover safety barrier, not evidence that all remaining cash flows are migrated.


## Passive business and territory income slice — 2026-12-08

Applied Supabase migrations:
- `prepare_wallet_backed_passive_income_v1`
- `fix_passive_income_fractional_accrual`

### Database
- Added private `player_passive_income_state` with a server-owned per-player accrual clock, backfilled for the two existing saves from the prior `incomeCollectedAt` timestamp.
- Added `claim_passive_income_wallet_v1(uuid)`, wallet-mode gated and authenticated-only. It locks the player's save, passive-income clock, and wallet; calculates the rate in SQL from stored buildings and controlled territories; credits wallet + positive ledger row atomically; and stores an idempotent replay response.
- Preserves fractional elapsed time until at least one whole currency unit is payable; caps each offline accrual claim at 8 hours, matching the existing gameplay cap. The clock advances only after a positive payout, so sub-hour accrual is not lost.
- Updated `save_player_non_economic_state(jsonb)` to preserve `buildings`, `territories`, and `incomeCollectedAt` from the database in wallet mode. Extended the direct-save trigger to block client edits to those fields once wallet mode is active.

### Frontend
- Commit `3960a6aac7314c90a579842ce5bae3f29a154374` routes wallet-mode passive income to the new server RPC; legacy mode keeps the previous client behavior.
- Follow-up commit `918b9567b789de985849adf141ea9f92437ecc8b` avoids a redundant claim immediately after the server refresh.
- Wallet mode remains disabled. Because asset purchase/sale/upgrade flows are not yet fully server-authoritative, this passive-income wallet path is prepared but must not be activated until those asset mutations are migrated too.

### Verification and safety
- Verified mode remains `legacy`; 2 passive-income clock rows, 2 wallets, 2 ledger rows, 0 replay rows, and wallet total remains 1,001,880.
- Verified RPC is SECURITY DEFINER with empty search_path, authenticated EXECUTE true, anon EXECUTE false; SQL function includes row locks and advances its clock only after positive payout.
- No player balances, wallet ledger rows, legacy cash, asset ownership, or inflation settings were changed. No authenticated end-to-end payout test has been run because current mode is legacy.
- GitHub Actions Android build workflow was queued for commit `918b9567b789de985849adf141ea9f92437ecc8b`; no successful build or deployment is claimed.

### Remaining prerequisites
- Migrate building/land acquisition, sale, and upgrade to server-authoritative wallet RPCs that update asset state atomically with debits/credits.
- Migrate territory capture, defense upgrades, raid resolution and territory ownership changes to server-side functions.
- Only after these asset writes are authoritative and tested may the passive-income RPC be activated with wallet mode.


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


## Job task completion wallet slice — 2026-12-08

- Applied migrations `add_wallet_backed_job_task_completion_v1` and `allow_job_task_wallet_ledger_types`.
- Added authenticated-only, wallet-mode-gated `complete_job_task_wallet_v1(task_id, request_id)`. It validates the assigned task and the player's authoritative career, locks involved wallets in stable user-id order, credits the task reward, adds +3 server-owned Respect for police theft-response tasks, and records the completed task plus an idempotent response.
- For theft alerts with a target player, the same database transaction updates the target's arrest count/criminal-record/jail state, applies the existing randomized jail decision, and debits a bounded police fine from the target wallet when no jail is imposed. Wallet ledger entries use signed `job_task_reward` and `police_fine` types.
- Added the two ledger types to the wallet transaction type/sign constraints.
- Frontend now uses the new RPC for specialty task completion only when economy mode is `wallet`; legacy mode keeps the existing RPC and local updates. Corrected the legacy police response branch to call its RPC only once.
- Verified the new RPC is SECURITY DEFINER with empty search_path, authenticated EXECUTE true and anon EXECUTE false; verified both ledger constraints include the new transaction types.
- Economy mode remains `legacy`. No player wallet, cash, Respect, task, or arrest records were changed by this implementation. Authenticated E2E and concurrent replay tests remain pending because wallet mode is not active. The GitHub Android build workflow for the latest frontend commit is still running; no successful APK build or Cloudflare deployment is claimed.
- Remaining wallet work includes crime settlement, territory/family operations and all remaining Respect sources before any cutover.


## Server-authoritative crime operations — 2026-12-08

Applied Supabase migrations:
- `add_wallet_backed_crime_operations_v1`
- `sync_police_intercepts_with_private_crime_state`

Database:
- Added private `player_crime_state` (arrest count + cooldowns) and `player_crime_operations` (server-owned active/completed operations); both have RLS enabled and no client table grants.
- Added authenticated-only RPCs `get_player_crime_state_wallet_v1()`, `start_crime_operation_wallet_v1(crime_type, request_id)`, and `resolve_crime_operation_wallet_v1(operation_id, request_id)`.
- The server now owns operation start/end timestamps, career/rank eligibility, cooldowns, risk rolls, rewards, Respect, fines, jail duration, criminal record and loss of government careers after arrest. A unique active-operation index prevents parallel crime attempts; replay requests are idempotent.
- Start RPC creates the police response task server-side. Resolve RPC checks whether police completed that task before the player's settlement, so an interception is handled without applying a second arrest/fine.
- Crime reward/fine wallet entries use the existing signed `crime_reward` and `fine` ledger types.
- Updated the wallet police-task completion RPC to keep the target's private arrest counter in sync with its server-owned crime state.

Frontend commit: `659489fb4512047187eabbc130ead3ca07141438`.
- Wallet-mode login hydrates active operation, arrest count and cooldowns from the private crime-state RPC.
- Wallet-mode crime start and completion now call server RPCs; no browser-side random roll or direct cash/Respect mutation is used for these operations.
- Legacy mode retains its prior behavior until the coordinated wallet cutover.

Verification:
- All three crime RPCs are SECURITY DEFINER with empty search_path; authenticated EXECUTE is true and anon EXECUTE is false.
- Database currently has 2 backfilled crime-state rows, 0 operation rows and 2 opening wallet-ledger rows. Economy mode remains `legacy`.
- No player balances, arrest counts, Respect, career, cooldown or active-operation data was changed by this implementation.
- Authenticated gameplay, police-interception, cooldown, jail and concurrency/replay tests remain pending because wallet mode is not active. No APK success or Cloudflare deployment is claimed.
- Wallet cutover remains blocked until remaining territory/family operations and all other cash/Respect paths are migrated and tested.


## Criminal family, gangster crew and Godfather foundation — 2026-12-09

Applied database migrations:
- `add_criminal_families_gangster_crews_and_godfather_progression`
- `fix_gangster_crew_specialty_lookup`
- `add_family_gated_criminal_trade_operations`
- `harden_gangster_crew_and_godfather_eligibility`
- `fix_criminal_trade_career_and_godfather_balance_source`

### Implemented
- Families now have one primary criminal specialty: theft, weapons, or drugs.
- Only the online family leader can set the specialty.
- A family leader can form a gangster crew only after the family has at least five online members and a specialty.
- Added a one-per-family Godfather appointment record. Claim requires criminal level 20, personal balance of at least $1,000,000, at least 20 family members, and a declared family specialty. A family cannot overwrite another active Godfather.
- Added private criminal XP/level fields (levels 1–20). Successful server-settled crime operations award XP; arrests do not. Level formula is one level per 100 XP, capped at 20.
- Added server-side wallet crime types for weapons trade and drug dealing. They require the criminal career and membership in a family whose specialty matches the trade. Both have higher rewards and high arrest/fine risk.
- Added authenticated UI controls for family specialty, gangster crew formation, criminal level, and Godfather eligibility.

### Safety and current limitations
- All new management RPCs require `auth.uid()`; authenticated EXECUTE is granted, anon/PUBLIC EXECUTE is revoked. Family leadership, membership count, criminal level, and cash balance are checked on the server.
- The wallet-backed weapons/drug operations are deliberately disabled in the current frontend while the economy remains in `legacy`; they become playable only after the complete wallet cutover and authenticated gameplay tests. This prevents a client-side fake reward path.
- Existing robberies still have their prior legacy behavior. The new 1–20 criminal XP progression is awarded by the server settlement trigger, so it will progress when the wallet-backed crime settlement path is active.
- Current verified database state after migration: economy mode remains `legacy`; two crime-state rows; zero crime operations; zero Godfather appointments; zero specialized families; zero gangster crews. No balances, cash, family memberships, or player saves were changed by these migrations.
- The GitHub Android build workflow for the latest frontend commit was queued; build completion and Cloudflare deployment are not yet verified.


## Criminal family eligibility — 2026-12-09

- `families.created_by` records the original creator and is required for new family records; existing rows were backfilled from `leader_id` where creator history was unavailable.
- The criminal-family panel is visible only to members when either the original creator or the current family leader has the authoritative `player_career_state.career_id = 'criminal'`.
- Specialty selection and gangster-crew formation enforce the same rule server-side. Weapons/drugs trade start also requires the family to pass this eligibility check and have the matching specialty.
- A legal-career player may still join any family; membership alone does not grant criminal-family status or change their career.
- The helper that evaluates eligibility is not executable by anon/authenticated clients. User-facing RPCs remain authenticated-only and enforce the eligibility rule server-side.


## Residential wallet wiring audit — 2026-12-09
- Frontend purchase/sale of residential units now calls `purchase_residential_unit_wallet_v1` / `sell_residential_unit_wallet_v1` in wallet mode, passes a fresh request UUID, and hydrates cash from the returned wallet balance. Legacy RPCs remain used only in legacy mode.
- Removed local offline salary credit during wallet-mode login hydration. Wallet mode now relies only on `claim_career_salary_wallet_v1`; this prevents client-side duplicate salary accrual.
- Frontend commit: `38357ccc7ac228002f9b19e8267e0f0ee79404f6`.
- Economy mode remains `legacy`; these branches are prepared but not live. Do not treat this as cutover completion.


## Regular jobs and family crew wallet slice — 2026-12-09
- Added private `player_regular_job_operations` with server-owned start/end times, server-defined job catalog rewards, crew bonuses, and one-active-job-per-player constraint.
- Added authenticated-only wallet-gated RPCs: `start_regular_job_wallet_v1`, `resolve_regular_job_wallet_v1`, and `get_active_regular_job_wallet_v1`. Payouts atomically update wallet, signed ledger, server-owned Respect and replay response.
- Added `mutate_family_crew_wallet_v1` for recruitment/training. Costs and role catalog are server-defined; it locks the save and wallet, updates the crew JSON, and records the negative ledger entry atomically.
- Extended wallet-mode safe-save and direct-save protection to preserve/block client edits to `familyMembers` and `activeJob`.
- Frontend commit: `13a2257a2bdfd9ec7cba1205b818cd2c6da51075`; regular jobs hydrate from the server and route start/claim through the wallet RPCs. Recruitment/training route through the server in wallet mode.
- During verification, a missing operation allowlist entry in `wallet_economy_requests` was found and corrected; the wallet ledger type/sign constraints were also aligned with the actual salary/passive-income RPC transaction types.
- SQL transaction-based simulated authenticated E2E testing was blocked by the safety layer; no production wallet mode was enabled and no balances/ledger rows were changed. Authenticated runtime tests remain required before cutover.
- Current mode remains `legacy`; territory operations, family battles, defense/fortification and remaining client-side cash/Respect paths still need migration.
- GitHub Actions Android build for commit `13a2257a2bdfd9ec7cba1205b818cd2c6da51075` completed successfully (run 137). This was CI output only; no APK release/deployment is being declared.


## Territory and family-battle wallet slice — 2026-12-09
- Added authenticated-only wallet-gated RPCs `mutate_territory_wallet_v1`, `refresh_territory_state_wallet_v1`, and `mutate_family_battle_wallet_v1`.
- Territory launch costs, eligibility, crew/building power, completion timing, territory rewards, defense bonuses, fortification costs, and raid expiry are now validated/settled by the database. Wallet and signed ledger changes are atomic with state updates.
- Family-battle opponent catalog, selection validation (selected IDs must exist in the server-owned crew; maximum three), combat power, entry costs, outcome, rewards and Respect changes are calculated/settled by the server.
- Wallet-mode safe-save and direct-save guard now protect `territoryOperation`, `pendingRaid`, `activeFamilyBattle`, and `battleHistory`. Client refreshes raid state from the server instead of deciding raid expiry/territory loss locally.
- Added database triggers to prevent a regular job or crime operation from starting while a territory raid/operation or family battle is active, and vice versa.
- Frontend commits: `f6f03b0bfda2ddf9b09eccaa2c2ff6d1e4ffe91e`, `2ca6a0f9683f59e64dfd5aacc3c2cf90c99d6705`, `dfd577eb8c651241ab4f6c749d005c1e6a557495`, `20acdbf7140c38a266fae68563ba822cb7245f40`.
- Verified the three new RPCs require `auth.uid()`, are wallet-mode gated, grant EXECUTE to authenticated only, and deny anon. Verified operation/ledger constraints include the new operation and transaction types, and both parallel-operation triggers exist.
- Economy mode remains `legacy`; no balances or ledger rows were changed. Authenticated E2E/concurrency tests are still outstanding, and wallet mode must remain disabled until these pass.


## Cutover safeguards and preview — 2026-12-09
- Added a service-role-only `preview_wallet_cutover_v1()` preflight and an explicit-approval-only `apply_wallet_cutover_v1(text)` atomic cutover function.
- Cutover records a per-player reconciliation snapshot in `wallet_cutover_reconciliation` and an audit row in `wallet_cutover_runs`; any nonzero wallet-vs-legacy difference is recorded as a signed `adjustment` ledger transaction. The function locks the economy-control row, inflation settings, all save rows and all wallet rows, then re-runs preflight after locking before making any change.
- The apply function is NOT called. It is restricted to service_role and requires an approval reference. Production remains in `legacy`.
- After cutover, a database trigger blocks legacy cash changes even when they originate from SECURITY DEFINER legacy RPCs. Safe-save preserves all wallet-owned fields; direct delete of `game_saves` is revoked.
- New wallet-mode player-save inserts are sanitized to server-defined starting assets/cash and initialize wallet, career, crime, progression and passive-income state. Re-inserting an existing wallet account's save is blocked.
- Wallet-mode save protection was extended to private crime arrests, cooldowns, criminal XP and level.
- Current read-only preview: 2 game-save accounts, 2 wallets, no orphan accounts, no invalid/missing cash, no missing opening-ledger entries, no wallet-ledger balance mismatches, no negative wallets, and all 4 required player-state tables are populated. Economy mode is still `legacy`; `wallet_ledger_authoritative=false`.
- Current live reconciliation estimate: legacy cash total **1,010,598**, existing wallet total **1,001,880**, one account mismatch, absolute/signed net adjustment **+8,718**. This is a live snapshot and may change until cutover.
- One save still contains a legacy pending Pickpocket operation. Preflight correctly blocks cutover until that operation is claimed or otherwise resolved in the live game; it was not automatically paid or deleted.
- Web-build validation now runs on source pushes and passed for commit `7ea5954e33dfb97582cc94d148059344ed4e6891`. Android APK workflow is manual-only and now runs `npm run build` before producing an APK, respecting the decision not to build an APK for every small change.


## Rollback-only authenticated RPC validation — 2026-12-09
- A temporary service-role-only validation harness simulated authenticated JWT claims, temporarily enabled wallet mode inside a rollback-only subtransaction, exercised wallet RPCs, then intentionally rolled back every write. The harness was dropped after testing.
- Passed: career confirmation/payroll, passive income, zero and positive residential rent, residential purchase/sale, regular-job start/settle/replay, family crew recruit/train, land purchase, market-business purchase, construction, property upgrade/sale, territory start/claim/fortify/defend/raid refresh, family battle start/claim, police task completion, crime start/settlement, economy snapshot and crime-state snapshot.
- The suite exposed and led to fixes for: missing `business_purchase` ledger type; ambiguous `response` variable references in territory/family-battle RPCs; crime settlement writing the legacy cash mirror; and police-intercepted crime operations incorrectly taking the normal reward branch.
- Re-tested successfully after fixes. A police interception test confirmed the crime operation returns caught/intercepted with zero crime reward/Respect and does not apply a second fine; police task settlement remains the single source of the arrest/fine.
- Verified after rollback: economy mode remains `legacy`; wallet balances remain 1,000,000 and 1,880; wallet ledger remains at the two original opening rows; no test tasks, operations, property ownership, residential ownership, or price observations remain.
- Security checks: no critical Supabase security findings. Authenticated access to wallet tables is read-only; private economy/state tables have no anon/authenticated table grants. `game_saves` retains owner-scoped SELECT/INSERT/UPDATE only; DELETE, TRUNCATE, REFERENCES and TRIGGER privileges are revoked.
- Current cutover remains blocked only by one saved legacy Pickpocket operation. The read-only preview still reports legacy cash total 1,010,598, wallet total 1,001,880, one mismatch, and a live adjustment estimate of +8,718; the final amount must be refreshed after the pending operation is resolved.


## Atomic wallet cutover completed — 2026-12-09

- User explicitly approved the final reconciliation and wallet activation.
- Canceled the remaining test-only legacy Pickpocket operation after recording its complete JSON snapshot, reason, timestamp, and approval reference in private audit table `private.legacy_operation_cancellations`. No $450 reward, 2 Respect, fine, or arrest was applied.
- Fresh preflight passed: 2 saves / 2 wallets, no orphan accounts, no missing/invalid cash fields, no active regular jobs or crime operations, no saved active operations, no missing private state, no negative wallets, and no ledger mismatches.
- Atomic cutover run `57de07b6-789d-45a0-b5ce-e5e1c71b7dea` completed successfully for 2 accounts.
- Economy control is now `wallet`; `city_inflation_settings.wallet_ledger_authoritative=true`.
- Final reconciliation: legacy cash total 1,011,328; wallet total before cutover 1,001,880; signed adjustment total +9,448. Account balances after cutover: 1,000,000 and 11,328.
- Per-account reconciliation rows record previous balance, signed adjustment and final wallet balance. Ledger sums match wallet balances (1,000,000 and 11,328); no active regular/crime operations remain.
- The cutover is database-verified. Web build validation for frontend commit `7ea5954e33dfb97582cc94d148059344ed4e6891` completed successfully. This does not establish that the latest frontend is deployed to Cloudflare or that browser-based authenticated E2E testing has passed.
- Android APK workflow remains manual-only; no new APK was generated for this cutover.
- Automatic inflation remains a separate next phase: `city_price_observations` has no trusted observations yet, so do not enable automatic price changes until the observation pipeline and admin controls are validated.
