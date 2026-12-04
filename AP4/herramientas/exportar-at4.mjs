import { chromium } from '@playwright/test';
import { pathToFileURL } from 'node:url';
import path from 'node:path';
const folder = path.resolve('../AT4_Diaz_Zaury');
const browser = await chromium.launch({ channel: 'chrome', headless: true });
try {
  const page = await browser.newPage({ viewport: { width: 1123, height: 794 }, deviceScaleFactor: 1.5 });
  await page.goto(pathToFileURL(path.join(folder, 'mapa.html')).href);
  await page.pdf({ path: path.join(folder, 'AT4_Diaz_Zaury.pdf'), printBackground: true, preferCSSPageSize: true });
  await page.screenshot({ path: path.join(folder, 'vista_previa.png'), fullPage: true });
  const bounds = await page.evaluate(() => ({ body: document.body.getBoundingClientRect().height, bottom: document.querySelector('footer').getBoundingClientRect().bottom, height: document.documentElement.scrollHeight }));
  console.log(bounds);
} finally { await browser.close(); }
