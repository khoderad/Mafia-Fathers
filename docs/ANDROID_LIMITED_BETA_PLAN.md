# Nexora City — Limited Public Android Beta Plan

## Release target
Limited public beta (small invited tester group), not a general public launch.

## Verified repository state (2026-12-09)
- React 19 + Vite frontend; Phaser 3.90 is installed.
- Supabase client and email/password authentication are present in `src/supabaseClient.js` and `src/AuthGate.jsx`.
- Capacitor 7 Android packaging is configured in `capacitor.config.ts`.
- Android workflow builds an **unsigned debug APK** for internal QA; it supports manual dispatch and relevant source pushes.
- Capacitor bundles the Vite `dist` output locally in the APK. The app shell can start without the website, but Supabase authentication, shared city data, chat and other online features still require internet and valid Supabase configuration.
- The manifest requests landscape orientation and fullscreen display.
- The graphics roadmap explicitly says device-level screenshot QA has not yet been completed.
- The wallet cutover has been prepared in Supabase in earlier work, but the current app still needs real authenticated gameplay QA against the deployed backend before beta sign-off.
- No signed release APK/AAB, Play Console track, tester invite list, or privacy-policy URL has been verified.

## Release gates (must pass in order)

### P0 — Stop-ship correctness and data integrity
- [ ] Confirm the production Cloudflare URL serves the exact Git commit intended for beta.
- [ ] Verify Supabase production URL and publishable key are configured in the Cloudflare build environment; never put service-role credentials in the app.
- [ ] Confirm email confirmation, sign-in, sign-out, password reset and session persistence on Android.
- [ ] Run two-account gameplay tests for wallet balance, purchases, income, jobs, crime, properties, territories and family actions.
- [ ] Verify replay/idempotency, insufficient-funds handling, offline/reconnect behavior and no duplicate rewards.
- [ ] Verify player saves survive app force-close, device restart and re-login.
- [ ] Confirm RLS and RPC permissions prevent cross-account reads/writes.
- [ ] Add support/reporting path for beta testers and a known-issues notice.

### P1 — Mobile experience and graphics
- [ ] Implement and visually validate the intended isometric camera (not just a rotated flat map).
- [ ] Fix mobile landscape framing, HUD overlap, bottom navigation clipping and touch target sizes.
- [ ] Test pan, pinch zoom, selection, dialogs, Android Back and keyboard behavior.
- [ ] Run visual QA on at least one small-screen and one large-screen Android device.
- [ ] Profile frame rate, memory, battery and thermal behavior; add reduced-motion/low-detail fallback if needed.

### P2 — Android packaging and distribution
- [ ] Decide beta distribution channel: Google Play closed testing (preferred for managed updates) or direct signed APK distribution.
- [ ] Set stable application ID and versionCode/versionName; do not change app ID after testers install.
- [ ] Replace debug artifact distribution with a signed release build.
- [ ] Store Android signing keystore and passwords only in GitHub Actions Secrets; never commit them.
- [ ] If using Play, prepare an Android App Bundle (AAB), Play App Signing and closed-testing tester list.
- [ ] If direct APK, build a signed release APK and provide checksum and version notes.
- [ ] Verify app icon, splash screen, package label, orientation, network failure messaging and minimum supported Android version.
- [ ] Publish privacy policy and accurate data-safety disclosures before inviting testers.

### P3 — Limited beta operation
- [ ] Start with 10–25 invited testers.
- [ ] Use a feedback form with device model, Android version, app version, steps, expected/actual result and screenshot.
- [ ] Track crash-free sessions, login success, save success, economy mismatches, frame rate and blocking bugs.
- [ ] Pause invitations if any data-loss, account-isolation, duplicated-reward or payment/economy exploit appears.
- [ ] Ship fixes in numbered beta builds; keep a rollback/revert plan.

## Current blockers
1. Latest isometric graphics and mobile camera work has not yet passed a confirmed build + on-device visual QA.
2. The current Android workflow produces a debug APK, not a signed distributable release.
3. Online gameplay still depends on correct Supabase production configuration and a reachable backend; verify these in the bundled Android build.
4. Authenticated end-to-end gameplay and two-account mobile tests remain outstanding.
5. Privacy-policy URL, data-safety disclosures and tester support process are not confirmed.

## Immediate next actions
1. Complete isometric map and mobile HUD work; wait for web CI to pass.
2. Deploy the exact tested web commit to Cloudflare and verify it in mobile Safari/Android browser.
3. Execute the P0 two-account backend and persistence test matrix.
4. Add release signing through repository secrets and create a signed Android beta artifact.
5. Test the signed artifact on real Android hardware before inviting the first beta cohort.

## Explicit non-actions
- Do not distribute the current debug APK as a public beta.
- Do not expose Supabase service-role keys or Android signing credentials.
- Do not claim the online game is offline-capable: the web shell is bundled locally, but shared gameplay and Supabase-backed features require network access.
- Do not call the beta production-ready until all P0 gates pass.
