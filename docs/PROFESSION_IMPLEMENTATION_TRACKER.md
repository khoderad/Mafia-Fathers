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
