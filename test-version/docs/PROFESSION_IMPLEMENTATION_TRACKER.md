# Nexora City — Profession Implementation Tracker

Last updated: 2026-12-09

## Verified platform state
- Supabase economy mode: `wallet`.
- `wallet_ledger_authoritative=true`.
- Two test accounts and two wallets are present.
- One wallet cutover run is recorded.
- Trusted traded-price observations: 0. Automatic inflation must remain disabled until real settled market trades are recorded and the configured model has adequate coverage.
- This tracker records implementation status, not a claim that all professions are ready.

## Approved profession rules
Source of truth: `docs/JOBS_AND_URBAN_ECONOMY_SPEC.md`.
- One active commercial office per player.
- Judge appointment requires Lawyer Level 3 and explicit approval.
- Taxi income combines daily base pay per active taxi and completed-ride revenue.
- Every profession receives its own dedicated management panel.
- Unowned city properties remain direct-purchase inventory and are not listed by agents.
- All transfers and rewards must be server-side, atomic and idempotent.
- Unapproved balance values remain configurable and unset.

## Implemented in this pass — commercial property foundation
- Added `residential_units.property_use` with residential/commercial values.
- Added municipal economy settings with an intentionally unset conversion fee.
- Added municipal treasury balance.
- Added one-active-office registry keyed by player.
- Added commercial property audit events.
- Added admin-only `admin_set_commercial_conversion_fee(bigint)`.
- Added wallet-authoritative `convert_residential_unit_to_commercial_v1(uuid,uuid)`. It locks the owned unit and wallet, checks the one-office rule, debits the configured fee, credits municipal treasury, changes property use and writes an audit event in one transaction.
- Added `municipal_fee` as a signed negative wallet ledger transaction type.
- Added an owned-apartment UI action to convert to a commercial office.
- The fee is intentionally unset; conversion correctly refuses until a city admin configures a fee. No fee or player balance was invented or changed.

## Still pending
1. Configure the municipal conversion fee through an admin UI after the balancing value is approved.
2. Real-estate agency: sale mandates, listings, 50% liquidation, 90/10 atomic sale settlement, revoke and audit.
3. Profession registration and dedicated profession dashboards.
4. Taxi fleet (minimum five active vehicles), rental contracts, configurable daily base pay, completed rides and expense tracking.
5. Lawyer case workflow, contracts, 30% success fee and 10-case level progression.
6. Judge appointment review, approved judicial permissions, conflict-of-interest checks and suspension of lawyer practice while appointed.
7. Gun-shop catalogue, stock, price controls, employee limit 10 and purchase/mission eligibility.
8. End-to-end two-account tests, replay/concurrency tests, localization, abuse prevention and mobile QA.

## Inflation
- Wallet authority is now enabled, but the live traded-price observation feed is empty.
- Do not activate automatic inflation or generate synthetic history. Record observations only from genuine completed transactions (such as future player-to-player property/vehicle/shop trades).

## Release gates
- The current debug APK is not a public beta release.
- Still required: real-device installation/visual QA, authenticated two-account gameplay tests, stable deployed web commit verification, signed Release APK/AAB, privacy policy/data-safety disclosure and tester support workflow.


## Real-estate agency backend foundation — 2026-12-09
- Added `real_estate_mandates` with one-active-mandate-per-property enforcement and request-id uniqueness.
- Added server RPCs to register an existing active commercial office as a real-estate agency, grant an owner-approved mandate, revoke an unsold mandate, and buy an agency listing.
- Listing purchase is wallet-mode-only and atomically transfers the property, debits the buyer, credits 90% to the owner and 10% commission to the agent, and writes three wallet ledger entries.
- RPCs require auth.uid(), use SECURITY DEFINER with empty search_path, and are executable by authenticated users only; listing rows are read-only to clients.
- The backend foundation has been applied. The dedicated real-estate management UI and authenticated two-account E2E tests are still pending; do not mark the profession complete yet.


## Taxi company foundation — 2026-12-09
- Added configurable taxi economy settings for daily base revenue per active taxi and a fixed fare per completed ride. Both values remain NULL until an admin explicitly configures them.
- Added player vehicle registration and a company fleet with a five-active-vehicle minimum for daily base claims.
- Added taxi company registration using the player's single active commercial office.
- Added vehicle rental contract offers (owner sets daily rent and 1–365 day duration) and company acceptance.
- Added atomic daily rental settlement: taxi company wallet is debited and vehicle-owner wallet credited, with one settlement per contract per day and matching ledger entries.
- Added an authenticated taxi company dashboard with owned vehicle registration, fleet view, rental offer/acceptance and daily rental payment actions.
- Added root-admin taxi rate controls.
- The daily base claim RPC checks five eligible active taxis, configured base rate and one claim per day. The rate is intentionally unset pending balancing approval.
- Taxi ride settlement is NOT enabled for authenticated clients: the RPC was explicitly revoked until trusted dispatch, passenger/driver authorization and a valid ride lifecycle are implemented. This prevents players from minting unlimited ride income.
- Taxi profession is therefore still in progress. Remaining: trusted ride dispatch and driver employment/assignment, automatic or scheduled rent/base processing, expenses/net reporting, contract termination/expiry handling, two-account E2E testing and UI polish.

## Build validation note
- Several intermediate web-build runs failed due to a malformed taxi handler string during rapid UI edits. The handler was repaired in commit `acb6c2ea2238f66172731a9d26f3629ca8e689eb`; a subsequent build for the later taxi-rental UI commit is being checked. Do not treat earlier failed runs as a release build.


## Real-estate profession UI and immediate release — 2026-12-09
- Added dedicated Real Estate tab in the Jobs area.
- Added agency registration action for players who already have an active commercial office.
- Added owner workflow to choose an active agency, set asking price and grant an exclusive mandate.
- Added active listing market view with server-side purchase action and owner mandate revocation.
- Added server-authoritative immediate property release at 50% of the unit's listed price, with wallet credit, property ownership reset, ledger entry and audit event. Active agency mandates block immediate release until revoked.
- Agency backend sale settles buyer debit, owner 90% share, agent 10% commission and ownership transfer atomically.
- Remaining real-estate work: better agent discovery/profile names, sold/cancelled history and commissions reporting, comprehensive UI states and two-account E2E tests.

## Taxi follow-up
- Added owner-side rental offers and company-side acceptance/payment actions in the taxi dashboard.
- Added server-authoritative daily rental payment transfer with company debit and vehicle-owner credit; one payment per contract per date.
- Daily taxi base and ride rates remain unset until admin balancing.
- The ride payout endpoint remains inaccessible to clients until a trusted ride dispatch lifecycle is implemented.


## Lawyer profession foundation — 2026-12-09
- Added lawyer progression state with level 1 baseline and completed-case counter.
- Added arrest timestamp tracking in player crime state. Existing arrested accounts are conservatively stamped at migration time; they must wait 30 days before lawyer eligibility.
- Lawyer registration and case acceptance require an active lawyer office, no current jail, and either no arrest history or 30 days since the last arrest.
- Added player complaint filing, lawyer acceptance contracts at the approved 30% success fee, case event audit trail, and read access limited to plaintiff, defendant, assigned lawyer, eligible active lawyers viewing filed cases, and city admins.
- Added root-admin adjudication workflow. Successful awards debit the defendant and distribute 70% to plaintiff / 30% to lawyer atomically; the lawyer gains one completed case and advances one level per ten completed cases. Rejected cases cancel the active lawyer contract.
- Added a dedicated Legal tab for complaint filing, case register, lawyer registration, case acceptance, and admin decisions.
- Award payment uses a distinct negative `legal_award` ledger type.
- Judge appointment and independent judicial permissions are still pending; current case decisions are root-admin-only until the judge workflow is implemented.
- Two-account authenticated E2E tests and legal workflow UI polish remain pending.


## Judge appointment foundation — 2026-12-09
- Added judge appointment requests and active/revoked judicial appointment records.
- Appointment requests require Lawyer Level 3 and an active lawyer office; approval rechecks eligibility.
- Root admin approval suspends the player's lawyer office. Revocation restores the office and ends judge permissions.
- Approved judges can read pending/represented cases and use the authoritative decision RPC.
- Judge decisions are blocked for own cases, cases where the judge is the contracted lawyer, and cases involving a player sharing the judge's family membership. Root admins retain administrative adjudication.
- Added Legal-tab UI for appointment submission, admin approve/reject, and judge case decisions.
- Remaining: expand conflict checks to explicit business/crew links when those case relationships exist, judicial audit/reporting, and two-account role testing.


## Gun shop profession foundation — 2026-12-09
- Added root-admin-managed product catalogue with configurable min/max prices, criminal-role eligibility and mission-time reduction seconds. No catalogue products or prices are pre-seeded.
- Added per-shop inventory. Root admin grants stock; shop owner sets the retail price within the configured range.
- Added employee invitations and acceptance with a maximum of ten active/pending employees per shop and one active shop assignment per employee.
- Added atomic wallet purchases: buyer is charged, shop owner receives business income, stock decreases and the buyer receives a persistent inventory item.
- Integrated purchased equipment into selected robbery missions (home robbery and bank heist): one item is consumed at mission start and reduces duration by the admin-configured number of seconds, bounded by a 30-second minimum. It does not change detection risk or unlock requirements.
- Added a dedicated Gun Shop dashboard for registration, price management, employee invitations, product market and purchases, plus root-admin catalogue/stock controls.
- Remaining: employee-specific permission enforcement, product returns/restocking workflow, shop operating expense/net reports, two-account E2E tests and balancing of the admin catalogue.


## Rollback-only two-account integration validation — 2026-12-09
- Ran a transaction-rollback integration scenario using the two existing test accounts. The harness intentionally rolled back every write after validation.
- Passed: commercial property conversion and municipal fee credit; taxi company registration; five-vehicle active fleet threshold and daily base payout; player vehicle rental offer/acceptance and daily rent transfer; passenger ride request, company assignment and passenger-to-company wallet settlement; gun shop catalogue/stock/price setup and purchase; buyer inventory persistence; robbery equipment consumption and duration reduction; real-estate agency registration, exclusive mandate grant/revoke and 50% immediate release; complaint filing and root-admin award settlement; Lawyer Level 3 appointment submission and root-admin approval.
- Verified after rollback: no test offices, vehicles, taxi rides, legal cases, gun-shop catalog items or purchased test inventory remained.
- Not covered by two available accounts: completed 90/10 agency sale (requires a third distinct buyer), lawyer commission with a distinct lawyer/plaintiff/defendant trio, and a judge ruling on a case with no party/family conflict. These remain explicit E2E gaps.

## Current release state
- Web build: successful on the latest application commit.
- Cloudflare Pages deployment: successful for the latest tracked repository commit.
- No new Android APK has been generated for these profession changes. The APK workflow remains manual-only; Android release still requires a later milestone build and device QA.


## Profession dashboard refinements — 2026-12-09
- Taxi: added driver invitations/acceptance, driver roster, company assignment of a ride to an active driver, and driver-only completion authorization. The company owner can still drive as a fallback. Drivers can view invitations and rides assigned to them.
- Real estate: added sold/revoked mandate history and a commission summary derived from wallet ledger entries.
- These refinements are included in the current web build validation. They have not yet been tested in a live browser session with both accounts.


## Gun shop employee permission refinement — 2026-12-09
- Inventory-role employees can update the shop's retail prices within the approved catalogue range.
- Shop owners can remove active employees or pending invitations.
- Shop-owner-only employee invitation/removal controls are separated from employee inventory controls in the dashboard.
- Sales-role employees do not receive inventory price-management permission.


## Taxi driver roster and assignment — 2026-12-09
- Added company driver invitations and acceptance, one active company per driver, and a configurable roster cap.
- Taxi dispatch can assign a ride to the company owner or an accepted driver. Only the assigned driver can complete the ride; a passenger cannot be assigned to drive their own ride.
- Invited drivers can see and accept invitations and view rides assigned to them.
- The fare remains paid by passenger to company; driver payroll/split is not specified in the approved design and is not invented.

## Gun shop role permissions — 2026-12-09
- Inventory-role staff may update retail prices within the admin-approved product range.
- Shop owners alone can invite/remove staff and grant stock remains root-admin-only.
- Sales-role staff do not receive inventory price permissions.


## Separate judiciary dashboard — 2026-12-09
- Added a dedicated Judiciary tab distinct from the lawyer/legal-services panel.
- Candidates can submit appointment requests from the judicial workflow after reaching Level 3.
- Root admins can review pending requests and revoke active appointments.
- Active judges can review pending/represented cases and issue approved/rejected rulings through the conflict-checked server function.


## Profession financial dashboards — 2026-12-09
- Taxi company panel now summarizes gross taxi/base income and rental expenses from wallet ledger entries.
- Lawyer panel now summarizes completed-case progression and 30% success-fee income from ledger entries.
- Gun shop panel now summarizes gross sales and remaining stock.
- Real-estate panel already summarizes agency commissions and mandate history.


## Additional role validation — 2026-12-09
- Rollback-only two-account validation passed for gun-shop inventory employee invitation/acceptance/removal and taxi driver invitation/acceptance.
- Verified the server rejects assigning a passenger as their own driver.
- All validation writes were rolled back; no test memberships, offices, vehicles or ride requests remain.


## Additional security/role validation — 2026-12-09
- Rollback-only test passed for inventory-role staff changing a shop price, while sales-role staff are denied that permission.
- Rollback-only test passed for an approved judge being blocked from deciding a case in which they are a party.
- No test records were committed.


## Approved bank loan and taxi debt specification — 2026-12-09
- Approved taxi debt threshold: USD 25,000; direct debt settlement includes a one-time 20% fee.
- Crossing the threshold triggers a profession Respect check (0–100); Respect >=70 qualifies the company to apply for a bank loan equal to its full outstanding debt.
- If taxi Respect is below 70, company-owned taxis are suspended and third-party rented vehicle contracts are terminated.
- Universal bank loan terms for all professions: 20% one-time fee; 3 days per USD 10,000, rounded up; clock starts when funds are credited.
- Player selects one owned eligible collateral asset: residential unit, commercial unit, or vehicle. System value/base price is authoritative; collateral value must be at least the principal.
- One whole asset secures each loan; pledged assets cannot be sold/transferred or reused as collateral. Full repayment releases collateral; default transfers the entire asset to the bank, even if it is worth more than principal.
- At the time this specification entry was first written, implementation had not started. The subsequent Bank operations implementation and Bank UI release-validation sections below supersede that initial status.


## Bank foundation implementation update — 2026-12-09
- Applied Supabase migration `20261209093718_create_bank_loan_and_profession_debt_foundation_v1`.
- Added central bank settings seeded with approved values: 20% loan fee, USD 10,000 blocks, 3 days per block, taxi debt threshold USD 25,000, taxi settlement fee 20%, minimum Respect 70/100.
- Added server-owned profession debt, bank loan, collateral, bank-owned asset and loan audit-event tables.
- Added `player_vehicles.base_price`; it is nullable until a system base price is assigned, so vehicles without a verified base price cannot yet qualify as collateral.
- Enabled RLS on all new tables; players can read only their own debt, loans, collateral and loan events. Direct client writes are revoked.
- Added matching migration SQL to GitHub at `supabase/migrations/20261209093718_create_bank_loan_and_profession_debt_foundation_v1.sql`.
- Verified seeded settings, RLS enabled on all six new tables, and owner-scoped read policies.
- Respect eligibility uses the existing server-owned `player_progression_state.respect` (0–100); no duplicate profession Respect field is being added.
- Remaining: secure RPCs for debt accrual/settlement, loan request/disbursement, repayment, collateral locking/release/default transfer; vehicle base-price catalog/admin controls; automatic overdue processing; bank/taxi UI and end-to-end tests.


## Bank operations implementation — 2026-12-09
- Added bank_treasury and per-profession debt-entry records, including creditor and idempotency references.
- Added secure RPCs for admin debt recording, player debt settlement, profession loan request/disbursement, full loan repayment, admin vehicle base-price configuration and service-only overdue-loan processing.
- Loan principal is the profession's full outstanding debt. For recorded creditor debts, the loan proceeds are routed to those creditors atomically; unassigned debt proceeds remain in the borrower's wallet. The debt is marked refinanced/settled as appropriate and the bank loan becomes the remaining obligation.
- Taxi rental settlement now records unpaid daily rent as taxi-company debt when the company cannot afford the rent. At the approved threshold, low-Respect taxi companies have owned fleet vehicles suspended and third-party rental contracts terminated.
- Taxi direct debt settlement charges the approved one-time 20% fee. No direct-settlement fee is invented for other professions; all bank loans retain the universal 20% fee.
- Added property/vehicle ownership-transfer and deletion guards while an asset is pledged. Whole-asset transfer on default records the asset in bank_owned_assets and removes the previous player's ownership link.
- Added a pg_cron job that invokes overdue-loan processing every five minutes. The processor is not executable by authenticated clients.
- Added admin-only read access for bank-wide loan/debt/collateral/treasury/forfeiture records, and admin vehicle base-price controls.
- Added a Bank tab to the Jobs area with personal debt, loan, collateral, repayment and collateral-selection views, plus bank administration views.
- Supabase migrations applied: nexora_bank_operations_v1, nexora_bank_collateral_guards_and_taxi_debt_v1, nexora_bank_admin_read_policies_v1, nexora_bank_wallet_transaction_types_v1, nexora_bank_creditor_settlement_and_fee_rules_v1, nexora_bank_asset_delete_guard_and_release_audit_v1.
- Wallet ledger constraints were extended to recognize bank loan disbursement, debt settlement, debt payment and loan repayment transactions.
- The latest UI commit is undergoing build/deployment validation. One intermediate UI build failed due to a malformed vehicle-price form; that issue was corrected in the following commit.
- End-to-end authenticated tests for issue/repay/default and live taxi-debt accrual are still pending. Attempts to run impersonated rollback tests were blocked by the SQL execution safety layer; no test debt, loan, collateral or ownership changes remain in production.
- Existing test-account Respect data includes a legacy value above 100. Taxi loan eligibility clamps the value to the approved 0–100 scale for the >=70 check; no historical Respect values were modified.
- Vehicle base prices are not automatically populated. A vehicle is not eligible as collateral until an administrator assigns its system base price. No real player vehicles were found in the current test dataset.


## Bank UI release validation — 2026-12-09
- Corrected the bank dashboard vehicle-price JSX after two intermediate build failures.
- Final UI commit: 9f587e1b0e0b573429db778979219bccc373d5c0.
- GitHub Actions web build: successful.
- Cloudflare Pages production deployment: successful; deployment ID bc7921c4-4de9-4899-bab1-c8e54a707fc8.
- Executed the overdue-loan processor against the empty live loan set; it returned success with zero loans processed. This validates the scheduled processor's no-op path, not the full default/forfeiture path.
- Verified the approved date/fee arithmetic: USD 10,000 = 3 days; USD 25,000 = 8 days; USD 30,000 = 9 days; USD 30,000 loan fee = USD 6,000.
- Production remains free of test debt entries, active loans, pledged collateral and bank-owned assets. No player wallet balances or owned assets were changed by validation.
- Full authenticated borrower/creditor E2E tests, real-device UI QA and testing of actual collateral forfeiture remain release gates.


## Car dealership profession — 2026-12-09
- Added the car_dealer career to the server career allowlist and career selector.
- Added a one-time USD 100,000 starter-credit account, separate from spendable wallet funds.
- Added a 15-model catalog across economy, mid-range and luxury categories.
- Added server RPCs for credit/wallet stock purchases and showroom vehicle sales at a 20% markup. Sale proceeds are credited to the player's wallet and recorded in wallet_transactions.
- Added player-owned showroom UI, category filters, stock list, sale controls and sales history.
- Added wallet ledger transaction types and idempotency operation allowlists for dealership purchases and sales.
- Rollback validation passed: selecting the career, buying a USD 5,000 vehicle with starter credit, and selling it for USD 6,000 produced USD 1,000 profit. All test rows and ledger entries were confirmed rolled back.
- GitHub Actions web build passed on app commit `c7094d0c9e1570510fdcfcfd59d101c4cb7548ee`.
- Cloudflare Pages production build and deployment passed for the app commit and the following tracker/spec commit. Production Pages project: `mafia-fathers`.
