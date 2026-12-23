import { chromium } from 'playwright';

const previewUrl = process.env.PREVIEW_URL;
if (!previewUrl) throw new Error('PREVIEW_URL is required.');

const browser = await chromium.launch({ headless: true });
try {
  const context = await browser.newContext({
    viewport: { width: 844, height: 390 },
    screen: { width: 844, height: 390 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
  });
  const page = await context.newPage();
  const pageErrors = [];
  const consoleErrors = [];
  page.on('pageerror', error => pageErrors.push(error.message));
  page.on('console', msg => { if (msg.type() === 'error') consoleErrors.push(msg.text()); });

  let response;
  let lastNavigationError;
  for (let attempt = 1; attempt <= 12; attempt += 1) {
    try {
      response = await page.goto(previewUrl, { waitUntil: 'domcontentloaded', timeout: 30_000 });
      if (response?.ok()) break;
      lastNavigationError = new Error(`HTTP ${response?.status() ?? 'no response'}`);
    } catch (error) {
      lastNavigationError = error;
    }
    if (attempt < 12) await new Promise(resolve => setTimeout(resolve, 5_000));
  }
  if (!response?.ok()) {
    throw new Error(`Preview did not return HTTP 2xx: ${lastNavigationError?.message ?? 'unknown error'}`);
  }

  // Retry once on transient Cloudflare edge MIME propagation right after deploy.
  let loaded = false;
  for (let tryNo = 1; tryNo <= 4; tryNo += 1) {
    try {
      await page.waitForSelector('main.nexora-auth-screen, .landscape-renderer-viewport', { state: 'visible', timeout: 20_000 });
      loaded = true;
      break;
    } catch {
      if (tryNo < 4) {
        pageErrors.length = 0;
        consoleErrors.length = 0;
        await new Promise(resolve => setTimeout(resolve, 5_000));
        await page.reload({ waitUntil: 'domcontentloaded', timeout: 30_000 });
      }
    }
  }
  if (!loaded) {
    const bodyText = await page.locator('body').innerText().catch(() => '');
    throw new Error(`App did not render. url=${page.url()} body=${JSON.stringify(bodyText.slice(0, 300))} pageErrors=${JSON.stringify(pageErrors)} consoleErrors=${JSON.stringify(consoleErrors)}`);
  }

  const isAuthScreen = (await page.locator('main.nexora-auth-screen').count()) > 0;
  if (isAuthScreen) {
    await page.locator('input[type="email"]').waitFor({ state: 'visible', timeout: 10_000 });
    await page.locator('input[type="password"]').waitFor({ state: 'visible', timeout: 10_000 });
    await page.locator('button.nexora-login-primary').waitFor({ state: 'visible', timeout: 10_000 });

    // Verify register toggle reveals username field cleanly.
    await page.locator('button.nexora-login-register').click();
    await page.locator('input[autocomplete="username"]').waitFor({ state: 'visible', timeout: 5_000 });
    // Switch back to login mode for screenshot.
    await page.locator('button.nexora-auth-secondary').click();
    await page.locator('button.nexora-login-register').waitFor({ state: 'visible', timeout: 5_000 });

    await page.screenshot({ path: 'landscape-preview-mobile.png' });
    if (pageErrors.length) {
      throw new Error(`Auth screen JavaScript errors: ${pageErrors.join(' | ')}`);
    }
    console.log(`Mobile landscape AuthGate smoke test passed: ${previewUrl}`);
  } else {
    const viewport = page.locator('.landscape-renderer-viewport');
    const canvas = viewport.locator('canvas');
    await canvas.waitFor({ state: 'visible', timeout: 30_000 });
    const trafficCount = await canvas.getAttribute('data-traffic-vehicles');
    if (Number(trafficCount) !== 90) {
      throw new Error(`Expected 90 visible traffic vehicles in the scene, got ${trafficCount ?? 'none'}.`);
    }
    const signalCount = await canvas.getAttribute('data-traffic-signals');
    if (Number(signalCount) !== 25) {
      throw new Error(`Expected 25 signalized intersections, got ${signalCount ?? 'none'}.`);
    }
    await page.screenshot({ path: 'landscape-preview-mobile.png' });
    if (pageErrors.length) {
      throw new Error(`Mobile preview JavaScript errors: ${pageErrors.join(' | ')}`);
    }
    console.log(`Mobile landscape Three.js smoke test passed: ${previewUrl}`);
  }
  await context.close();
} finally {
  await browser.close();
}
