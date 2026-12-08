# Nexora City

**BUILD YOUR CITY. SHAPE YOUR LEGACY.**

Nexora City is an online strategy and city-building game in active prototype development, targeting a limited public Android beta.

## Current technical foundation
- React 19 + Vite frontend
- Phaser 3.90 installed for game rendering
- Supabase client authentication (email/password) in the frontend
- Cloudflare Pages web deployment
- Capacitor 7 Android wrapper
- Responsive city interface and SVG-based 2.5D/isometric city map
- Wallet-backed economy paths and server-side Supabase RPCs are present in the current codebase; production gameplay still requires authenticated end-to-end QA.

## Run locally
```bash
npm install
npm run dev
```

Production build:
```bash
npm run build
```

## Android test build
The GitHub Actions workflow `.github/workflows/android-apk.yml` is manual-only. It currently creates a **debug APK** for internal QA. The Capacitor configuration points to the deployed Cloudflare Pages URL, so this test wrapper requires an internet connection and a working web deployment.

Do not distribute the debug APK as a public beta. A signed release APK or AAB, signing secrets, device QA, privacy policy and beta distribution setup are still required.

## Limited public beta
See [docs/ANDROID_LIMITED_BETA_PLAN.md](docs/ANDROID_LIMITED_BETA_PLAN.md) for release gates, test coverage, current blockers and next steps.

## Security
- Never commit `.env`, service-role keys, keystores or signing passwords.
- Use only Supabase publishable/anon credentials in the client.
- All authoritative economic changes must be validated by server-side RPCs and row-level security.
