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

  // The graphics-lab badge was intentionally removed; do not require it in the smoke test.
  const viewport = page.locator('.landscape-renderer-viewport');
  await viewport.waitFor({ state: 'visible', timeout: 30_000 });
  const canvas = viewport.locator('canvas');
  await canvas.waitFor({ state: 'visible', timeout: 30_000 });
  const trafficCount = await canvas.getAttribute('data-traffic-vehicles');
  if (Number(trafficCount) !== 90) {
    throw new Error(`Expected 90 visible traffic vehicles in the scene, got ${trafficCount ?? 'none'}.`);
  }
  await page.waitForFunction(() => {
    const activeCanvas = document.querySelector('.landscape-renderer-viewport canvas');
    return activeCanvas?.getAttribute('data-traffic-moving') === 'true';
  }, { timeout: 10_000 });
  const progressBefore = await canvas.getAttribute('data-traffic-progress');
  await page.waitForTimeout(1_500);
  const progressAfter = await canvas.getAttribute('data-traffic-progress');
  if (!progressBefore || !progressAfter || progressBefore === progressAfter) {
    throw new Error(`Traffic vehicles are present but their positions are not changing over time (${progressBefore} -> ${progressAfter}).`);
  }

  const mapBox = await viewport.boundingBox();
  const canvasBox = await canvas.boundingBox();
  if (!mapBox || mapBox.width < 300 || mapBox.height < 180) {
    throw new Error(`Map is not usefully visible on the mobile landscape viewport: ${JSON.stringify(mapBox)}.`);
  }
  if (!canvasBox || canvasBox.width < 300 || canvasBox.height < 180) {
    throw new Error(`Three.js canvas is not usefully visible: ${JSON.stringify(canvasBox)}.`);
  }
  if (pageErrors.length) {
    throw new Error(`Mobile preview JavaScript errors: ${pageErrors.join(' | ')}`);
  }

  await page.screenshot({ path: 'landscape-preview-mobile.png' });
  console.log(`Mobile landscape Three.js smoke test passed: ${previewUrl} (${Math.round(canvasBox.width)}×${Math.round(canvasBox.height)} canvas).`);
  await context.close();
} finally {
  await browser.close();
}
