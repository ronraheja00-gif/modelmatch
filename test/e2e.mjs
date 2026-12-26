// Browser test. Needs Playwright with Chromium. Uses invented demo models, so no network is needed.
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { createApp } from '../server.js';
import { demoHub } from '../fixtures/demo.js';
const { chromium } = createRequire(import.meta.url)('playwright');

const out = fileURLToPath(new URL('./output/', import.meta.url));
await mkdir(out, { recursive: true });
let down = false;
const hub = { search: (a) => (down ? Promise.reject(new Error('test outage')) : demoHub.search(a)) };
const app = createApp({ hub, demo: true });
await new Promise((r) => app.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${app.address().port}`;
const browser = await chromium.launch();

async function fill(page, { field = 'Law', goal = 'Draft letters to clients', budget = 'flexible', ram = '16', gpu = 'none', privacy = 'any', commercial = 'yes' } = {}) {
  await page.fill('#field', field);
  await page.fill('#goal', goal);
  await page.click('text=Continue');
  await page.check(`[name=budget][value=${budget}]`);
  await page.selectOption('#ram', ram);
  await page.selectOption('#gpu', gpu);
  await page.check(`[name=privacy][value=${privacy}]`);
  await page.check(`[name=commercial][value=${commercial}]`);
}
const noOverflow = async (page) => assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'page scrolls sideways');

try {
  await Promise.all([['phone', 375, 812], ['tablet', 900, 1100], ['computer', 1440, 900]].map(async ([name, width, height]) => {
    const page = await browser.newPage({ viewport: { width, height } });
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    await page.goto(base);
    await page.click('text=Continue');
    assert.match(await page.textContent('#step1 [data-error]'), /field.*goal/);
    await page.click('#profiles >> text=Education');
    assert.equal(await page.textContent('#step1 [data-error]'), '', 'choosing a field clears the error');
    assert.equal(await page.locator('#examples button').count(), 3);
    await noOverflow(page);
    await page.screenshot({ path: `${out}${name}-1.png`, fullPage: true });
    await fill(page);
    await noOverflow(page);
    await page.screenshot({ path: `${out}${name}-2.png`, fullPage: true });
    await page.click('#find');
    await page.waitForSelector('.model');
    assert.equal(await page.locator('.model').count(), 3);
    assert.ok(await page.isVisible('#demo'));
    assert.ok((await page.locator('.unknown-value').count()) > 0, 'unknown facts are marked');
    await noOverflow(page);
    assert.ok(!(await page.locator('.more').first().isVisible()), 'details start hidden');
    await page.locator('.toggle').first().click();
    assert.equal(await page.locator('.model.open').count(), width >= 900 ? 3 : 1);
    await noOverflow(page);
    await page.screenshot({ path: `${out}${name}-4.png`, fullPage: true });
    await page.locator('.toggle').first().click();
    assert.equal(await page.locator('.model.open').count(), 0);
    const tops = await page.locator('.model').evaluateAll((n) => n.map((x) => Math.round(x.getBoundingClientRect().top)));
    assert.equal(new Set(tops).size, width >= 900 ? 1 : 3);
    await page.screenshot({ path: `${out}${name}-3.png`, fullPage: true });
    await page.selectOption('#task', 'translation');
    await page.waitForSelector('text=sample-translation-small');
    assert.match(await page.textContent('#reading-note'), /You chose/);
    await page.click('#change');
    assert.ok(await page.isVisible('#step2'));
    assert.equal(await page.inputValue('#ram'), '16');
    assert.deepEqual(errors, []);
    await page.close();
  }));
  const page = await browser.newPage();
  await page.goto(base);
  await fill(page, { field: 'Beekeeping', goal: 'Find objects in photos', privacy: 'device', budget: 'free' });
  down = true;
  await page.click('#find');
  await page.waitForSelector('text=Hugging Face could not be reached');
  assert.ok(await page.isVisible('#step2'));
  down = false;
  await page.click('#find');
  await page.waitForSelector('.model');
  assert.equal(await page.locator('.model.no').count(), 0, 'device-only results never include models that do not fit');
  console.log('Browser tests passed');
} finally {
  await browser.close();
  app.close();
}
