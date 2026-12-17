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

  const response = await page.goto(previewUrl, { waitUntil: 'networkidle', timeout: 60_000 });
  if (!response?.ok()) throw new Error(`Preview returned HTTP ${response?.status() ?? 'no response'}.`);

  await page.waitForFunction(() => {
    const root = document.querySelector('#root');
    return root && root.children.length > 0 && root.innerText.trim().length > 0;
  }, { timeout: 30_000 });

  const previewOnly = await page.locator('.landscape-preview-app, .landscape-renderer-viewport').count();
  if (previewOnly > 0) {
    throw new Error('The deployment is still showing the map-only LandscapePreview instead of the complete game.');
  }

  const rootText = await page.locator('#root').innerText();
  if (!rootText.trim()) throw new Error('The complete game did not render visible UI.');

  const rootBox = await page.locator('#root').boundingBox();
  if (!rootBox || rootBox.width < 300 || rootBox.height < 180) {
    throw new Error(`The game UI is not usefully visible on mobile landscape: ${JSON.stringify(rootBox)}.`);
  }

  if (pageErrors.length) {
    throw new Error(`Mobile game JavaScript errors: ${pageErrors.join(' | ')}`);
  }

  await page.screenshot({ path: 'landscape-preview-mobile.png', fullPage: true });
  console.log(`Complete Three.js game shell smoke test passed: ${previewUrl} (${Math.round(rootBox.width)}×${Math.round(rootBox.height)}).`);
  await context.close();
} finally {
  await browser.close();
}
