# Nexora City

**BUILD YOUR CITY. SHAPE YOUR LEGACY.**

Nexora City is an online strategy and city-building game in active prototype development, targeting a limited public Android beta.

## Current technical foundation
- React 19 + Vite frontend.
- Custom SVG 2.5D/isometric city renderer. Phaser 3.90 is installed for future rendering work but is deliberately not initialized while the SVG map is active.
- Supabase client authentication (email/password) and online game data.
- Cloudflare Pages web deployment.
- Capacitor 7 Android wrapper with the web build bundled locally in the APK.
- Landscape, immersive Android presentation.
- Wallet/ledger and server-side RPC foundations are present; production gameplay still requires authenticated end-to-end QA.

## Run locally
```bash
npm install
npm run dev
```

When Supabase variables are absent, this copy automatically opens a **visual-only landscape map preview**. It uses no account, backend, or production Supabase configuration. Set `VITE_LANDSCAPE_PREVIEW=true` to force this mode even when test credentials exist.

Production build:
```bash
npm run build
```

The isolated Cloudflare Pages test deployment and its required test-only GitHub Actions secrets are documented in [docs/CLOUDFLARE_TEST_PREVIEW.md](docs/CLOUDFLARE_TEST_PREVIEW.md). It uses a separate Pages project and never deploys this copy to the production Pages project.

## Android test build
The GitHub Actions workflow `.github/workflows/android-apk.yml` builds an **unsigned debug APK** for internal QA. It can be started manually and is also triggered by relevant source, dependency, asset, or Capacitor configuration changes on `main`.

The APK bundles the Vite `dist` output and starts locally in the Capacitor WebView. Authentication, shared city data, chat, and other online features still require internet access and valid Supabase configuration. The APK is not an offline version of the online game.

Do not distribute the debug APK as a public beta. A signed release APK or AAB, signing secrets, real-device QA, privacy policy and beta distribution setup are still required.

## 3D traffic preview
- The isolated Three.js landscape preview loads the supplied `LowPoly_Cars_01_fbx.FBX` asset and places 90 vehicle instances on the street lanes. This is a visual test scene only; it is not merged into the production SVG map.

## Graphics status
The live game map is currently a custom SVG/2.5D scene. The separate `unity-android` branch is a native 3D rendering prototype and is not yet integrated with the live game's player data, economy, businesses, authentication, or 144-plot city state. Do not treat its APK as the complete game.

See [docs/CITY_GRAPHICS_ROADMAP.md](docs/CITY_GRAPHICS_ROADMAP.md) and [docs/ANDROID_LIMITED_BETA_PLAN.md](docs/ANDROID_LIMITED_BETA_PLAN.md) for graphics, QA, release gates, and blockers.

## Security
- Never commit service-role keys, keystores or signing passwords.
- Use only Supabase publishable/anon credentials in the client.
- All authoritative economic changes must be validated by server-side RPCs and row-level security.
- The legacy save/economy migration and full two-account regression testing must be completed before public beta.
