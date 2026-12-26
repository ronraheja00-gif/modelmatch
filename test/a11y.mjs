// Accessibility check with axe on every view, on a computer and a phone size. Needs Playwright and axe-core. No network.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { createApp } from '../server.js';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const axe = await readFile(process.env.AXE_PATH ?? require.resolve('axe-core/axe.min.js'), 'utf8');

const app = createApp({ demo: true });
await new Promise((r) => app.listen(0, '127.0.0.1', r));
const browser = await chromium.launch();
try {
  await Promise.all([['computer', 1440, 900], ['phone', 375, 812]].map(async ([size, width, height]) => {
    // Without motion, so colours are measured at rest. The page's own script policy would block axe.
    const context = await browser.newContext({ viewport: { width, height }, bypassCSP: true, reducedMotion: 'reduce' });
    const page = await context.newPage();
    page.setDefaultTimeout(8000);
    const check = async (view) => {
      await page.evaluate(`${axe};0`);
      const { violations } = await page.evaluate(() => axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa', 'best-practice'] }));
      assert.deepEqual(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`), [], `${view} on a ${size}`);
    };
    await page.goto(`http://127.0.0.1:${app.address().port}`);
    await page.waitForSelector('#score-list li');
    await check('landing page');
    await page.fill('#check-name', 'demo-models/sample-text-generation-small');
    await page.press('#check-name', 'Enter');
    await page.waitForSelector('#check-result .model');
    await page.locator('#check-result .toggle-save').click();
    await check('checked model');
    await page.locator('.hero [data-start]').click();
    await page.click('text=Continue');
    await check('first step with an error');
    await page.fill('#field', 'Law');
    await page.fill('#goal', 'Draft letters');
    await page.click('text=Continue');
    await page.click('#find');
    await check('second step with an error');
    for (const [k, v] of [['budget', 'flexible'], ['privacy', 'any'], ['commercial', 'yes']]) await page.check(`[name=${k}][value=${v}]`);
    await page.selectOption('#ram', '16');
    await page.selectOption('#gpu', 'none');
    await page.click('#find');
    await page.waitForSelector('#sheet .model');
    await page.locator('#sheet .toggle').first().click();
    await page.click('#others summary');
    await check('results');
    await page.locator('#sheet .see').first().click();
    await check('steps to run a model');
  }));
  console.log('No accessibility problems found');
} finally { await browser.close(); app.close(); }
