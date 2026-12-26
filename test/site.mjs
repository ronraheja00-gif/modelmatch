// Checks the published site like a visitor would, on a computer and a phone size. Needs Playwright and internet access.
// Usage: npm run check:site [-- <address>]. It first waits until the site serves the current commit.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
const { chromium, devices } = createRequire(import.meta.url)('playwright');

const site = process.argv[2] ?? 'https://ronraheja00-gif.github.io/modelmatch/';
const commit = process.env.GITHUB_SHA ?? execFileSync('git', ['rev-parse', 'HEAD']).toString().trim();
const proxy = process.env.HTTPS_PROXY ? { proxy: { server: process.env.HTTPS_PROXY } } : {};
const browser = await chromium.launch(proxy);
try {
  const probe = await browser.newPage();
  let live = '';
  for (let i = 0; i < 160 && live !== commit; i++) {
    if (i) await new Promise((r) => setTimeout(r, 3000));
    live = (await (await probe.request.get(`${site}version.txt?${Date.now()}`)).text()).trim();
  }
  assert.equal(live, commit, 'the site serves this commit');
  const missing = await probe.request.get(`${site}no/such/page`);
  assert.equal(missing.status(), 404);
  assert.match(await missing.text(), /This page does not exist/);
  assert.equal((await probe.request.get(`${site}social.jpg`)).status(), 200);
  await probe.close();
  await Promise.all([['computer', { viewport: { width: 1440, height: 900 } }], ['phone', devices['iPhone 13']]].map(async ([name, options]) => {
    const page = await browser.newPage(options);
    page.setDefaultTimeout(25000);
    const problems = [];
    page.on('pageerror', (e) => problems.push(e.message));
    page.on('response', (r) => { if (r.status() >= 400) problems.push(`${r.status()} ${r.url()}`); });
    await page.goto(site);
    await page.waitForSelector('#score-list li', { state: 'attached' });
    await page.click('.hero [data-start]');
    await page.fill('#field', 'Law');
    await page.fill('#goal', 'Summarise contracts');
    await page.click('text=Continue');
    await page.selectOption('#ram', '16');
    await page.selectOption('#gpu', 'none');
    for (const [k, v] of [['budget', 'flexible'], ['privacy', 'any'], ['commercial', 'yes']]) await page.check(`[name=${k}][value=${v}]`);
    await page.click('#find');
    await page.waitForSelector('.model, #step2 [data-error]:not(:empty)');
    const models = await page.locator('.model h2').allTextContents();
    assert.equal(models.length, 3, `three models on a ${name}: ${await page.textContent('#step2 [data-error]')}`);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'no sideways scrolling');
    assert.deepEqual(problems, []);
    console.log(`${name}: ${models.join(', ')}`);
  }));
  console.log(`Live site works at ${commit.slice(0, 7)}`);
} finally { await browser.close(); }
