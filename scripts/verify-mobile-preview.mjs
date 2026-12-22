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

  // Wait for the Three.js viewport, logging page/console diagnostics if it does not appear.
  const viewport = page.locator('.landscape-renderer-viewport');
  try {
    await viewport.waitFor({ state: 'visible', timeout: 30_000 });
  } catch (err) {
    const bodyText = await page.locator('body').innerText().catch(() => '');
    throw new Error(`Viewport timeout. url=${page.url()} body=${JSON.stringify(bodyText.slice(0, 300))} pageErrors=${JSON.stringify(pageErrors)} consoleErrors=${JSON.stringify(consoleErrors)} :: ${err.message}`);
  }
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
  const signalPhase = await canvas.getAttribute('data-signal-phase');
  if (!['green','yellow','red'].includes(signalPhase ?? '')) {
    throw new Error(`Traffic signal controller did not expose a valid phase: ${signalPhase ?? 'none'}.`);
  }
  const stoppedCount = await canvas.getAttribute('data-traffic-stopped');
  if (stoppedCount === null || !Number.isFinite(Number(stoppedCount))) {
    throw new Error('Traffic controller did not expose vehicle stop/queue state.');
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
