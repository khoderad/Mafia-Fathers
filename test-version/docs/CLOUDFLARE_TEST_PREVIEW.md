# Isolated Cloudflare Pages test preview

The landscape-map copy deploys to a separate Cloudflare Pages project. It does not deploy to or change the production `mafia-fathers` Pages project.

## Deployment target

- Project: `mafia-fathers-landscape-test`
- Preview branch alias: `landscape-test`
- Expected public URL after a successful deployment: <https://landscape-test.mafia-fathers-landscape-test.pages.dev>
- Build root: `test-version/`
- Build command: `npm run build`
- Output directory: `test-version/dist`
- The build sets `VITE_LANDSCAPE_PREVIEW=true`. This selects the backend-free map demo, so no production Supabase URL, key, redirect setting, or other production configuration is needed.

The deploy workflow is `.github/workflows/test-version-cloudflare-preview.yml` in the repository root. It runs only for pushes to the active test branch or a manual dispatch. It creates the dedicated Pages project if necessary, deploys only the `test-version/dist` output as the `landscape-test` preview branch, then opens the public URL in mobile-landscape Chromium and checks that the map is visible without JavaScript errors.

## One-time test-only setup

In the GitHub repository, open **Settings → Secrets and variables → Actions** and add these as dedicated test secrets:

- `TEST_CLOUDFLARE_API_TOKEN` — a Cloudflare API token permitted to create and deploy the dedicated test Pages project.
- `TEST_CLOUDFLARE_ACCOUNT_ID` — the Cloudflare account ID that will own the test project.

Do not send these values in chat. Do not copy or edit production Pages environment variables or Supabase settings. The workflow reads only the two `TEST_CLOUDFLARE_*` secrets and targets only `mafia-fathers-landscape-test`.

Once the secrets are present, push a change to the active test branch or manually run **Test Version Cloudflare Pages Preview** from the GitHub Actions tab. The workflow summary publishes the URL only after deployment and mobile verification succeed. A failed run does not produce a verified public link.


## Production deployment note

The production Pages project `mafia-fathers` builds from this `test-version/` directory on the active Three.js branch. The isolated preview project remains separate.
