# Nexora City — Jobs & Urban Economy Specification

Status: Approved design specification; implementation not yet completed.
Project repository: `khoderad/Mafia-Fathers`
Game name: Nexora City

## 1. Final global rules

- Judge appointment: a player must first reach Lawyer Level 3, then submit an appointment request. The player may act as a judge only after the request is approved.
- Commercial offices: each player may own/manage only one active commercial office at a time.
- Taxi-company revenue: combined model — a daily base payment for each active taxi plus additional revenue from completed rides.
- Each profession must have its own dedicated management window (profession-specific dashboard).
- A residential property may be converted to a commercial office/shop through the property details panel by paying a municipal conversion fee. The fee is credited to the city/municipal treasury.
- Conversion fees, taxi base rates, ride fares, and other economy balance values remain configurable and must not be hard-coded until balancing values are approved.

## 2. Property use, conversion, and sales

### Property conversion
- In the property details panel, show a **Convert** action to the owner.
- Allow eligible residential units to be converted to commercial use (office, shop, and other supported business premises).
- Charge the owner a conversion fee set by the municipality/game economy.
- Credit the fee to the municipal treasury.
- Enforce the global limit of one active commercial office per player. A player must not bypass this limit by opening multiple professions from multiple units.
- The exact supported property classes and any restrictions by building type are configurable.

### Unowned properties
- Properties that have never been purchased and are available in the city remain directly purchasable by clicking the building and using the normal purchase flow.
- These properties are not listed through real-estate agents.

### Owner resale
For a property already owned by a player, provide two distinct options:
1. **Immediate release/liquidation:** the owner may release the property and receive 50% of its total financial/property value immediately.
2. **Agency sale:** the owner chooses an active real-estate agent and grants that agent an exclusive sale mandate. The property is then listed by that agent.

Agency sale flow:
- On clicking Sell, show the list of active real-estate agents.
- The owner selects one agent and grants the sale mandate.
- The property appears in that agent's managed listings.
- When another player purchases the listing, transfer ownership to the buyer and automatically distribute the sale proceeds: 90% to the owner and 10% commission to the agent.
- The 10% commission is calculated from the final sale price.
- A listing must have at most one active mandate at a time.
- The owner should be able to revoke the mandate while the property remains unsold.
- Prevent the owner from purchasing their own listing or completing duplicate sales.

## 3. Professions

### 3.1 Real-estate agent (مشاور املاک)
Requirements:
- One eligible property converted to a commercial office.
- Registration/activation as a real-estate business.
- The player must be within the one-active-commercial-office limit.

Gameplay:
- Manage properties consigned by their owners.
- Display listing details, owner, asking price, listing status, and time listed.
- Complete sales to other players.
- Automatically pay 90% of the sale price to the owner and 10% to the agent.
- Unowned city properties remain outside the agency system and use direct purchase.

Dedicated management window:
- Active listings
- Sold properties
- Cancelled/revoked mandates
- Listing details and status
- Commission per sale
- Total commissions and transaction history

### 3.2 Taxi company (شرکت تاکسی‌رانی)
Requirements:
- At least five vehicles in the active fleet.
- One commercial office (a residential unit may be converted).
- Vehicles may be company-owned or rented from other players, subject to active fleet rules.

Gameplay and revenue:
- The company receives a configurable daily base payment for each active taxi.
- The company also earns revenue from completed rides.
- Vehicle owners may voluntarily rent their cars to a taxi company of their choice.
- A vehicle rental contract defines the daily rent paid to its owner and the contract duration.
- Rental payments are credited to the vehicle owner according to the contract.
- Only active, eligible vehicles count toward the minimum fleet size and daily base payment.
- Inactive, broken, or otherwise unavailable vehicles must not generate taxi income.
- Track company income and rental/operating expenses separately.

Dedicated management window:
- Active taxi fleet
- Vehicle model and details
- Vehicle owner (company or player)
- Active/inactive/maintenance status
- Completed rides and ride revenue
- Daily base revenue per active taxi
- Rental agreements, daily rent, and expiry
- Drivers/employees
- Total income, expenses, and net result

### 3.3 Lawyer (وکیل)
Requirements:
- One commercial office.
- Clean-record eligibility: the player has never been imprisoned, or at least one month has elapsed since the most recent arrest/detention, according to the game's justice records.

Gameplay:
- Players who file complaints may hire a lawyer to help progress their cases faster.
- The lawyer may review and accept eligible cases.
- On successful acceptance/outcome of a complaint, 30% of the amount received by the complainant is paid to the lawyer, according to the agreed contract.
- The precise definition of a successful complaint and the payment trigger must be enforced by the authoritative case system to prevent duplicate payouts.
- Every 10 completed cases increase the lawyer's level by one.
- Rejected, cancelled, duplicate, or unfinished cases do not count toward level progression.

Dedicated management window:
- Available cases
- Accepted/active cases
- Completed cases
- Rejected/cancelled cases
- Client contracts
- Case status and history
- Lawyer level and completed-case progress
- Fees/commissions and income history

### 3.4 Judge (قاضی)
Requirements and appointment:
- The player must first reach Lawyer Level 3.
- The eligible player submits a judge appointment request.
- Appointment is not automatic: the request must be reviewed and approved before judge permissions are granted.
- The approval authority and review criteria are configurable and require a separate game-administration decision.
- Once appointed, the player works in the judicial section of the police department.
- A player acting as a judge must not simultaneously act as a lawyer. Disable or suspend lawyer practice while judge appointment is active.

Gameplay:
- Review complaints and case evidence.
- Accept or reject complaints according to game rules.
- Issue rulings and case outcomes.
- Handle eligible appeals/reviews if that feature is enabled.
- Prevent a judge from handling their own cases or cases involving their own businesses, close family/crew, or direct conflicts of interest.

Dedicated management window:
- Pending complaints
- Cases under review
- Evidence and case timeline
- Decisions/rulings
- Completed cases
- Eligible appeals
- Judge activity and decision history

### 3.5 Gun shop (اسلحه‌فروشی)
Requirements:
- One eligible commercial shop/property.
- Up to 10 employees.

Gameplay:
- Sell the in-game weapon catalogue to eligible players, including players in criminal roles.
- Manage product prices and inventory.
- In-game weapons/equipment may reduce the time required for selected robbery missions, according to balance rules.
- Equipment must not remove detection/arrest risk or bypass mission requirements.
- Product availability, purchase eligibility, and mission effects are controlled by game rules.
- Employee permissions should be limited by the shop owner's role settings.

Dedicated management window:
- Product catalogue and prices
- Inventory/stock
- Sales and transaction history
- Employees (maximum 10)
- Revenue, expenses, and profit
- Product availability and eligibility

## 4. Profession-specific management interface

Every profession must have its own **Profession Special** / dedicated management panel. Do not use one generic panel with only a title change.

The panel should show only the actions, records, metrics, and permissions relevant to that profession. At minimum:
- Overview and current business status
- Profession-specific operations
- Assets/listings/cases/fleet/products
- Employees or contracts where relevant
- Income, expenses, commissions, and transaction history
- Status indicators and actionable empty states

The existing shop interface should show its product list and prices. The lawyer interface should separate available, active, and completed cases. The taxi-company interface should show active taxis, vehicle models, and income.

## 5. Shared implementation and data-integrity requirements

- All money transfers, property transfers, commissions, fees, rent payments, and case rewards must be validated and applied atomically by a trusted server/database function; never trust client-calculated balances.
- Use unique transaction identifiers and idempotent processing to prevent duplicate charges or payouts.
- Store ownership, property-use type, listing mandate, business ownership, employment, vehicle ownership, rental contracts, case status, appointments, and financial transactions as separate auditable records.
- Enforce one active commercial office per player at the data layer, not only by hiding UI controls.
- Enforce one active sale mandate per property.
- Check eligibility and permissions on every relevant operation.
- Keep an auditable history for property sales, business conversions, taxi rentals, case decisions, and all financial transactions.
- Use configurable economy settings for fees and rewards. Do not invent or hard-code values that have not been approved.
- Add clear loading, success, error, empty, and permission-denied states to all profession panels.

## 6. Decisions still requiring balancing/product approval

The following values or policies have not yet been specified and must remain configurable/TBD:
- Municipal conversion fee amounts and whether fees vary by property type.
- Taxi daily base payment per active vehicle.
- Ride pricing, trip generation, and how ride revenue is split between company and driver.
- Taxi rental contract minimum/maximum duration and default rent guidance.
- Whether the 30% lawyer fee is calculated from the complainant's gross award or net amount after other deductions.
- Who reviews judge appointment requests and the detailed appointment criteria.
- The weapon catalogue, shop stock replenishment, pricing limits, and exact mission-time reductions.
- Whether the one-commercial-office rule permits a player to own a separate residence while operating one office (recommended: yes; the limit applies to active commercial offices/business premises, not ordinary residential ownership).

## 7. Suggested implementation order

1. Data model and server-authoritative economy/transaction foundation.
2. Property conversion and one-commercial-office enforcement.
3. Real-estate mandates, listings, direct purchases, and sale settlement.
4. Profession registration and dedicated management-panel framework.
5. Taxi fleet, player vehicle rentals, daily base revenue, and ride revenue.
6. Lawyer cases, contracts, fee settlement, and level progression.
7. Judge appointment workflow and judicial permissions.
8. Gun-shop inventory, employees, and purchase eligibility.
9. Audit logs, abuse prevention, localization, and end-to-end tests.

This document is the approved product/design specification. It does not claim that these professions or backend systems are already implemented.


## 8. City-wide inflation and economy control (approved direction)

### Admin controls
The root admin panel will include a dedicated **Economy & Inflation** card with three mutually exclusive modes:
1. **Manual inflation:** the administrator enters a percentage adjustment, reviews the preview, and confirms. Validate configured minimum/maximum and record the actor, timestamp, previous value, new value, and reason.
2. **Automatic inflation:** the server calculates a recommended adjustment from a configurable economic model using money supply, currency creation/sinks, transaction activity, and a representative price index. The admin explicitly enables automatic mode; the system recalculates on a defined server-side interval and applies bounded changes. Never calculate or apply inflation in the browser.
3. **Inflation disabled / fixed economy:** stop all inflation adjustments. Existing base prices and scheduled income/reward amounts remain fixed, while normal gameplay transactions continue.

### Economic behavior
- Inflation changes must not directly reduce or increase existing player wallet balances.
- Apply inflation through a centralized, versioned economy-price/rate layer to eligible future prices, fees, wages, rents, rewards, and operating costs; do not rewrite historical transactions or past purchases.
- Use compounding per period, not repeated reapplication on every login or page load.
- Support category-specific multipliers and explicit exclusions (e.g. player cash balances, historical ledger entries, already signed contracts unless their terms explicitly permit indexation).
- Provide an admin preview of representative item/property/service prices before manual confirmation or automatic-mode activation.
- Add configurable floor, ceiling, maximum change per period, calculation interval, and cooldown. No arbitrary numeric defaults should be hard-coded before balancing approval.
- Maintain an immutable inflation history/audit trail with mode, rate, calculation inputs/summary, actor, timestamp, and resulting economy version.
- Automatic calculation must consider net currency issuance versus sinks, money supply/velocity proxies, and transaction price index. Income/expense totals alone are insufficient to estimate price inflation.
- The automatic model must be deterministic, explainable, bounded, and testable; admins can switch back to manual or fixed mode at any time.

### Implementation/security
- Store the active mode, rate, model parameters, and version centrally in the database.
- Only verified city administrators may change settings or activate modes. Validate admin authorization inside server-side functions, not in UI state.
- Price resolution and financial settlement must read the same active economy version on the server to avoid client-side tampering and mixed-version transactions.
- Add tests for repeated calls, concurrent updates, mode switching, upper/lower bounds, rounding, disabled mode, and unchanged existing balances.
- This section defines the approved product direction. A secure database foundation is now deployed (see implementation addendum below); admin UI, automatic model, and full economy-wide application remain pending.


### 8.1 Bank-facing inflation information and admin UI presentation (approved)

**Public Bank information panel**
- Show the current **monthly inflation rate** as a clear percentage in the bank's public information/details panel.
- Show a historical inflation chart in the same panel, using only persisted server-side monthly snapshots/history records. The chart must show month labels and the actual recorded monthly rate; never fabricate or interpolate missing history as if it were observed data.
- If no history exists yet, show a clear empty state (e.g. "No inflation history recorded yet") rather than sample values.
- Explain whether the displayed rate is the active manual rate, the latest automatically calculated rate, or 0% because inflation is disabled.
- The bank panel is read-only for ordinary players. It must not expose admin controls or private economic calculation inputs.

**Root admin panel**
- Display all three mutually exclusive controls together in the Economy & Inflation card: **Manual**, **Automatic**, and **Disabled / Fixed Economy**.
- Manual mode shows the monthly percentage input, a preview, and an explicit confirm action.
- Automatic mode clearly indicates that the server calculates and applies the monthly rate; show the current rate and next scheduled calculation when available.
- Disabled mode clearly communicates that inflation adjustments are paused and the economy remains fixed; it must not disable ordinary gameplay transactions.
- Always visually identify the currently active mode, distinct from hover/focus states.

**Color and responsive behavior**
- Selected/active mode must receive a persistent active background and contrasting text/border; inactive modes retain the normal surface background; hover and keyboard-focus styles must not overwrite the selected state.
- Apply the same semantic state colors consistently across all three controls and their status indicators. Ensure adequate contrast in both light and dark themes, and verify mobile layout, RTL Persian and LTR English layouts.
- When the mode changes, update the active background immediately after the server confirms the change; on error, retain the previous confirmed mode and show an error state. Do not optimistically display an unpersisted mode as active.
- Use semantic design tokens/classes rather than inline color hacks so theme changes propagate correctly.

**Acceptance checks**
- Bank panel displays the persisted current monthly rate and real monthly history; empty history has a proper empty state.
- Admin panel shows all three modes simultaneously and the confirmed mode is visually obvious.
- Manual input is expressed as a monthly rate; all labels and previews explicitly say monthly.
- Selected backgrounds remain correct after refresh, mode changes, theme changes, and on mobile/RTL.


### 8.2 Implementation addendum — secure database foundation deployed (2026-12-08)

Deployed to Supabase project `duxksyvxzbfuzpnbawai`:
- Created `public.city_inflation_settings` as a single-row central settings store. Initial mode is `disabled`, monthly rate `0.0000`, and the automatic engine is explicitly marked unavailable.
- Created `public.city_inflation_history` for persisted mode/rate snapshots with actor, timestamp, and optional note.
- Enabled RLS on both tables. Signed-in players have SELECT only; direct INSERT/UPDATE/DELETE are not granted. Anonymous users have no access.
- Added `public.admin_set_city_inflation(text,numeric,text)` as the server-side mutation RPC. It requires a signed-in user and checks `public.is_city_admin()` inside the database function. EXECUTE is granted only to authenticated users; the function rejects non-admins.
- Manual mode validates a non-negative monthly rate and honors configurable floor/ceiling values when set. Disabled mode writes a 0% rate. Each accepted change creates a history record.
- Automatic mode is intentionally rejected until the server-side calculation engine and schedule are deployed. The UI must label this mode as not yet available rather than implying it is active.

Verification:
- Confirmed the singleton settings row is present with `disabled / 0.0000`.
- Confirmed RLS is enabled on both tables.
- Confirmed authenticated SELECT is allowed while authenticated INSERT and anonymous SELECT are denied.
- Confirmed anonymous EXECUTE on the admin RPC is false and authenticated EXECUTE is true; the RPC itself enforces city-admin authorization.
- Supabase Security Advisor reports the new admin RPC under the SECURITY DEFINER authenticated-function lint. This is intentional for the protected RPC because it performs a server-side city-admin check before mutation; this finding is not equivalent to unrestricted access.
- No authenticated admin/non-admin session was available for a live RPC behavior test. That remains a required integration test.

This is a database foundation only. It does not yet apply inflation to gameplay prices, wages, rents, rewards, balances, or transactions.


### 8.3 Initial UI implementation committed (2026-12-08)

- Added a read-only monthly inflation rate/source panel and persisted-history bar chart to the bank interior details view. The chart renders an explicit empty state when no history exists.
- Added the Economy & Inflation card to the existing Root Administration panel. Manual and Disabled / Fixed controls call the server RPC; Automatic is visible but disabled with an explicit not-yet-available label until the calculation engine exists.
- The active mode styling is based on the server-confirmed settings row, not optimistic client state. RPC errors preserve the previously loaded active mode and display an error message.
- Added responsive styling for the three mode cards, monthly rate entry, and bank history chart.
- Code is committed to the repository. The Android build workflow triggered by the App.jsx commit is still running; UI build verification and live authenticated RPC tests are pending.


### 8.4 Automatic inflation engine and monthly scheduler — deployed (2026-12-08)

- Added `public.city_inflation_periods` for idempotent monthly calculation outcomes and metric snapshots.
- Added private-by-default `public.city_price_observations` for actual traded unit-price records. Direct client access is denied. A server-only helper, `record_city_price_observation`, is available for future trusted transaction RPCs to record actual completed trades.
- Added admin-only RPC `admin_configure_city_inflation_engine(jsonb)`. Formula weights, baseline, target velocity, rate bounds, maximum monthly movement, and minimum data thresholds must be explicitly provided by an authenticated city admin. No unapproved economic defaults are pre-filled.
- Added server-only `run_city_inflation_period()`. It calculates a monthly rate from signed net wallet issuance/sinks, gross transaction volume divided by money supply (velocity proxy), and month-over-month quantity-weighted traded-price index change. It clamps the result to configured limits and the configured maximum change from the previous automatic rate.
- Added a `pg_cron` monthly job named `nexora-city-monthly-inflation` scheduled for 00:00 UTC on the first day of each month. The function processes the previous completed calendar month and uses a unique period key to prevent duplicate application.
- Added automatic configuration controls to Root Administration. Automatic mode remains locked unless all required settings are saved and the authoritative wallet ledger is enabled.
- Added a server-side `wallet_ledger_authoritative=false` safety gate. It currently remains false because legacy client-side cash flows still exist; automatic inflation cannot be enabled until all gameplay income and expense paths are moved to the secure wallet ledger.
- Current live data check: wallet ledger contains only two opening-balance rows and zero non-opening transactions. No traded-price observations have been recorded. Therefore automatic inflation is intentionally not active and no synthetic rate has been generated.
- Verified pg_cron extension/job, RLS/grants on four inflation tables, server-only scheduler/function grants, and safe-mode invocation. No player balances were changed.
- Security Advisor flags the two admin SECURITY DEFINER RPCs as callable by authenticated users; each performs an internal `is_city_admin()` check. A live authenticated admin/non-admin integration test remains outstanding.

This completes the automatic calculation engine and scheduler foundation, but does not yet complete authoritative wallet migration or apply inflation multipliers to gameplay prices, salaries, rents, rewards, and costs.


### 8.5 Formula integrity and UI polish (2026-12-08)
- Enforced signed transaction amounts at the database layer: inflows are positive and expense/sink types are negative; opening balances remain positive and are excluded from monthly issuance calculations.
- Improved the traded-price index to compare like-for-like item keys across the two months and quantity-weight the per-item price changes, avoiding distortion from changing product mix.
- Fixed mode validation so Disabled / Fixed can always return to 0%, even when an admin has configured a positive minimum inflation floor for Manual/Automatic rates.
- Active mode background is explicitly preserved during hover and keyboard focus.
- Automatic mode remains locked by the authoritative-wallet safety gate; current legacy client cash writes have not yet been migrated.


## 9. Approved cross-profession bank loans and taxi-company debt rules (2026-12-09)

### Shared profession debt settlement
- A taxi company may accumulate unpaid operating/rental obligations up to a debt threshold of USD 25,000.
- When the company settles accumulated debt directly, it pays the outstanding principal plus a one-time 20% settlement fee (total = debt × 1.20).
- Crossing the USD 25,000 threshold triggers a profession credit check. The existing server-owned player Respect (`player_progression_state.respect`, capped at 100) is used as the eligibility score; 70 or higher qualifies the taxi company owner to apply for a bank loan. Do not introduce a separate profession Respect field.
- If Respect is below 70, company-owned taxis are suspended and rented vehicles owned by other players have their rental contracts terminated. These consequences apply to the taxi fleet only; the system must preserve ownership and contract audit history.
- If Respect is 70 or higher, the company may obtain a bank loan equal to its full outstanding debt, subject to sufficient eligible collateral.

### Bank loan rules — apply to all professions
- The same loan terms apply to every profession.
- Loan fee: one-time 20% of principal. Total repayment = principal × 1.20.
- Repayment period: 3 days for each USD 10,000 of principal, rounded up to the next whole USD 10,000 block. Formula: `ceil(principal / 10000) × 3 days`.
- The repayment clock starts when the approved loan is credited to the profession's account.
- Collateral must be owned by the borrowing player and have a system-recorded value at least equal to the loan principal. Eligible collateral: residential units, commercial units, and vehicles.
- Collateral value is taken only from the property's registered system value or the vehicle's registered base price; player asking/listing prices are ignored.
- The player selects the collateral asset. The simplest implementation is one whole asset per loan; an asset cannot secure more than one active loan or be transferred/sold while pledged.
- If the loan is not fully repaid by its due time, the entire pledged asset is forfeited and ownership is transferred to the bank, even when its value exceeds the loan principal. The transfer and loan default must be recorded atomically and audibly.
- A loan can be issued only after the server verifies profession eligibility, outstanding debt, collateral ownership/value/availability, and the absence of another active loan for the same debt.
- Loan issuance, fee calculation, repayment, default, collateral lock/release, and asset transfer must be server-authoritative, atomic, idempotent, and recorded in the wallet ledger/audit trail.
- Use whole-day deadlines and server timestamps. Display the exact due date/time to the player. Partial payments do not count as full settlement; the loan remains active until the total due is paid.
- After full repayment, release the collateral immediately. After default, do not automatically liquidate or return the asset; it remains bank-owned until a future bank asset-management feature is defined.

### Simplest workflow defaults
- When a profession crosses its configured debt threshold, show the player the eligibility result and, if eligible, a bank-loan action.
- The player chooses one eligible unpledged asset; the server validates it and issues the loan in one transaction.
- If the player is ineligible or has no sufficient collateral, do not create a loan. Apply only the profession-specific fallback already defined (for taxi: suspend company-owned vehicles and terminate third-party rental contracts).
- All percentages, thresholds, Respect requirements, loan terms, and eligible collateral categories are stored as central configurable economy settings, seeded only with the approved values above.


## Car dealership profession
- Selecting the car dealership career grants a one-time USD 100,000 inventory credit. The credit is separate from the player's spendable wallet, cannot be withdrawn, and is never reissued if the player changes careers and later returns.
- The dealership owner buys vehicles from a central catalog divided into economy, mid-range, and luxury categories. Purchased vehicles become inventory in that player's own showroom.
- Initial catalog: 15 models, five per category, with system purchase prices from USD 5,000 to USD 100,000.
- Each vehicle's showroom sale price is exactly 120% of its purchase price (20% gross margin). On sale, the full sale price is credited to the player's wallet and recorded in the wallet ledger.
- After the one-time credit is spent, the dealer may purchase additional stock using spendable wallet funds. Sale proceeds are unrestricted and may be spent or reinvested.
- Career eligibility, credit balance, stock purchases, sales, and ledger entries are server-authoritative, transactional and idempotent. Players can only manage their own showroom inventory.
