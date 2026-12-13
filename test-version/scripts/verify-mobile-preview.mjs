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
  page.on('pageerror', error => pageErrors.push(error.message));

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

  await page.locator('.landscape-preview-badge').waitFor({ state: 'visible', timeout: 30_000 });
  await page.locator('.map-shell').waitFor({ state: 'visible', timeout: 30_000 });
  await page.locator('.ios-city-map').waitFor({ state: 'visible', timeout: 30_000 });

  const mapBox = await page.locator('.map-shell').boundingBox();
  if (!mapBox || mapBox.width < 300 || mapBox.height < 180) {
    throw new Error(`Map is not usefully visible on the mobile landscape viewport: ${JSON.stringify(mapBox)}.`);
  }
  if (pageErrors.length) {
    throw new Error(`Mobile preview JavaScript errors: ${pageErrors.join(' | ')}`);
  }

  await page.screenshot({ path: 'landscape-preview-mobile.png' });
  console.log(`Mobile landscape smoke test passed: ${previewUrl} (${Math.round(mapBox.width)}×${Math.round(mapBox.height)} map viewport).`);
  await context.close();
} finally {
  await browser.close();
}
