/* Browser smoke check for a new entry. Run from the folder containing index.html. */
const { chromium } = require('playwright-core');
const { pathToFileURL } = require('node:url');
const path = require('node:path');
(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME || '/usr/bin/google-chrome',
    headless: true, chromiumSandbox: true,
    args: ['--disable-dev-shm-usage', '--disable-background-networking', '--disable-extensions']
  });
  try {
    for (const [width, height] of [[1280, 760], [390, 844]]) {
      const page = await browser.newPage({ viewport: {width, height}, offline: true });
      page.on('pageerror', e => { console.error(e.message); process.exitCode = 1; });
      await page.goto(pathToFileURL(path.resolve('index.html')).href);
      await page.waitForFunction(() => window.ARQ && document.querySelector('canvas'));
      await page.waitForTimeout(1050);
      console.log(width, await page.evaluate(() => [
        !!window.ARQ, document.querySelectorAll('canvas').length, document.body.innerText.slice(0,450)
      ]));
      await page.screenshot({path:'view-' + width + '.jpg', quality:86, timeout:16000});
      await page.close();
    }
  } finally {
    await browser.close();
  }
})().catch(e => { console.error(e); process.exitCode = 1; });
