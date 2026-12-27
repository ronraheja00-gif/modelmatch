// Browser test. Needs Playwright with Chromium. Uses invented demo models, so no network is needed.
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { createApp } from '../server.js';
const { chromium } = createRequire(import.meta.url)('playwright');

const out = fileURLToPath(new URL('./output/', import.meta.url));
await mkdir(out, { recursive: true });
const app = createApp({ demo: true });
const real = createApp();
for (const a of [app, real]) await new Promise((r) => a.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${app.address().port}`;
const browser = await chromium.launch();
const open = async (options) => { const page = await browser.newPage(options); page.setDefaultTimeout(8000); return page; };

async function fill(page, { field = 'Law', goal = 'Draft letters to clients', budget = 'flexible', ram = '16', gpu = 'none', privacy = 'any', commercial = 'yes' } = {}) {
  if (await page.isVisible('#home')) await page.click('.hero [data-start]');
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
    const page = await open({ viewport: { width, height } });
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    await page.goto(base);
    // The landing page: every section is there, scores are real, and its controls work.
    assert.equal(await page.locator('#home section').count(), 10);
    await noOverflow(page);
    await page.waitForSelector('#score-list li');
    assert.equal(await page.locator('#screen article').count(), 3);
    const first = await page.textContent('#score-list');
    await page.click('#score-fields >> text=Retail');
    assert.notEqual(await page.textContent('#score-list'), first);
    const few = await page.locator('#score-list li').count();
    // Other tests load when they are picked.
    await page.click('#score-kinds >> text=Search');
    await page.waitForSelector('#score-fields >> text=Hindi');
    await page.click('#score-fields >> text=Hindi');
    assert.match(await page.textContent('#score-list'), /multilingual/);
    await page.click('#score-kinds >> text=Sorting photos');
    await page.waitForSelector('#score-list >> text=siglip2-base-patch16-224');
    await page.click('#score-kinds >> text=Forecasting');
    await page.waitForSelector('#score-list >> text=by amazon');
    // Models that read aloud can be heard.
    await page.click('#score-kinds >> text=Reading aloud');
    await page.click('#score-fields >> text=Marathi');
    await page.waitForSelector('#score-list >> text=mms-tts-mar');
    await page.click('#score-kinds >> text=Writing');
    await page.waitForSelector('#score-fields >> text=Marathi');
    const everyone = await page.textContent('#score-all');
    await page.selectOption('#score-ram', '8');
    await page.waitForSelector('#score-list .need');
    assert.notEqual(await page.textContent('#score-all'), everyone);
    await page.selectOption('#score-ram', '');
    await page.waitForSelector('#score-list .need', { state: 'detached' });
    if (await page.isVisible('#score-all')) { await page.click('#score-all'); assert.ok(await page.locator('#score-list li').count() > few); }
    const question = await page.textContent('#reply .question');
    await page.click('#next-question');
    assert.notEqual(await page.textContent('#reply .question'), question);
    await page.click('#memory >> text=64 GB');
    assert.equal(await page.locator('#fits .no').count(), 0, '64 GB holds a 70 billion model at 4-bit');
    // Checking one model: found by name, saved, checked again after a hardware change, and errors explained.
    await page.click('#check-form >> text=Check this model');
    assert.match(await page.textContent('#check-error'), /Enter a model/);
    await page.fill('#check-name', 'https://huggingface.co/demo-models/sample-text-generation-small/tree/main?x=1');
    await page.press('#check-name', 'Enter');
    await page.waitForSelector('#check-result .model');
    assert.match(await page.textContent('#check-result'), /Made forWrite, chat/);
    assert.ok(await page.evaluate(() => document.querySelector('#check-result').offsetHeight) < 1100, 'the answer is compact');
    await noOverflow(page);
    await page.locator('#check').screenshot({ path: `${out}${name}-check.png` });
    await page.click('#check-result >> text=/^Save$/');
    assert.equal(await page.locator('#saved-list li').count(), 1);
    await page.fill('#check-name', 'nothing/like-this');
    await page.press('#check-name', 'Enter');
    await page.waitForSelector('text=No public model on Hugging Face matches');
    await page.fill('#check-name', 'text-generation');
    await page.press('#check-name', 'Enter');
    await page.waitForSelector('text=Which one do you mean?');
    await page.click('#saved-list button');
    await page.waitForSelector('#check-result .model');
    // A check can be opened from a link.
    const linked = await open({ viewport: { width, height } });
    await linked.goto(`${base}/#model?name=demo-models%2Fsample-text-generation-small&ram=8&gpu=none`);
    await linked.waitForSelector('#check-result .model');
    assert.equal(await linked.inputValue('#check-ram'), '8');
    assert.ok(await linked.isVisible('text=Copy a link to this check'));
    await linked.waitForFunction(() => { const y = document.querySelector('#check').getBoundingClientRect().top; return y > -10 && y < 200; });
    await linked.close();
    // Two saved models can be compared.
    assert.ok(!(await page.isVisible('#compare')), 'one model is not a comparison');
    await page.fill('#check-name', 'demo-models/sample-text-generation-unsized');
    await page.press('#check-name', 'Enter');
    await page.waitForSelector('#check-result >> text=sample-text-generation-unsized');
    await page.click('#check-result >> text=/^Save$/');
    await page.click('#compare');
    await page.waitForSelector('#compared .model');
    assert.equal(await page.locator('#compared .model').count(), 2);
    await noOverflow(page);
    await page.locator('#check').screenshot({ path: `${out}${name}-compare.png` });
    // Models typed together are compared too, for the laptop picked, and the comparison opens from a link.
    await page.fill('#check-name', 'demo-models/sample-text-generation-small, demo-models/sample-text-generation-unsized');
    await page.press('#check-name', 'Enter');
    await page.waitForSelector('#check-result >> text=The comparison is below');
    await page.waitForSelector('#compared >> text=Copy a link to this comparison');
    await page.fill('#check-name', 'a/a, b/b, c/c, d/d');
    await page.press('#check-name', 'Enter');
    assert.match(await page.textContent('#check-error'), /up to 3/);
    const both = await open({ viewport: { width, height } });
    await both.goto(`${base}/#compare?names=demo-models%2Fsample-text-generation-small%2Cdemo-models%2Fsample-text-generation-unsized&ram=8&gpu=none`);
    await both.waitForSelector('#compared .model');
    assert.equal(await both.locator('#compared .model').count(), 2);
    assert.equal(await both.inputValue('#check-ram'), '8');
    await noOverflow(both);
    await both.close();
    // A field card fills in the first step, Back returns to the same place, and the main button starts empty-handed.
    await page.click('#field-list >> text=Draft lesson plans');
    assert.equal(await page.inputValue('#goal'), 'Draft lesson plans and quizzes');
    assert.equal(await page.inputValue('#field'), 'Education');
    await page.goBack();
    assert.ok(await page.isVisible('#home'));
    assert.ok(await page.evaluate(() => scrollY) > 500, 'Back keeps the place on the landing page');
    await page.reload();
    await page.click('.hero [data-start]');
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
    // Real files and steps to run, where the file list could be read.
    assert.match(await page.textContent('.model'), /Needs 2.9 GB, you have 12 GB free/);
    await page.click('.model >> text=How to run it');
    assert.match(await page.textContent('#run-about'), /compressed copy by demo-copies. The Q4_K_M file is 0.8 GB/);
    assert.deepEqual(await page.locator('#run-list h3').allTextContents(), ['Ollama', 'LM Studio', 'llama.cpp']);
    assert.match(await page.textContent('#run-list'), /ollama run hf.co\/demo-copies\/sample-text-generation-small-GGUF:Q4_K_M/);
    assert.ok(await page.evaluate(() => document.querySelector('#run').scrollWidth <= document.querySelector('#run').clientWidth), 'long commands scroll inside their box');
    await page.locator('#run-list .light').first().click();
    await page.waitForSelector('#run-list >> text=/Copied|Selected/');
    await page.screenshot({ path: `${out}${name}-run.png` });
    await page.click('#run >> text=Close');
    const tops = await page.locator('.model').evaluateAll((n) => n.map((x) => Math.round(x.getBoundingClientRect().top)));
    assert.equal(new Set(tops).size, width >= 900 ? 1 : 3);
    await page.screenshot({ path: `${out}${name}-3.png`, fullPage: true });
    assert.equal(await page.locator('#ask .thinking, #results .thinking').count(), 0, 'the thinking lights stop with the search');
    // The saved model is known here too, more options can be opened, and a link brings the same search back.
    assert.equal(await page.locator('.toggle-save').first().textContent(), 'Saved');
    await page.click('#others summary');
    assert.equal(await page.locator('#others-list li').count(), 6);
    await noOverflow(page);
    await page.evaluate(() => { window.copied = []; Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async (t) => { window.copied.push(t); } } }); });
    await page.click('#copy-text');
    await page.click('#copy-link');
    await page.waitForSelector('#copy-link >> text=Copied');
    const [text, link] = await page.evaluate(() => window.copied);
    assert.match(text, /1\. demo-models\/sample-text-generation-small[\s\S]*Commercial use: Allowed[\s\S]*Not legal advice/);
    assert.ok(!link.split('#')[0].includes('letters') && link.split('#')[1].includes('letters'), 'the goal sits after the #');
    const other = await open({ viewport: { width, height } });
    const asked = [];
    other.on('request', (r) => asked.push(r.url()));
    await other.goto(link);
    await other.waitForSelector('.model');
    assert.equal(await other.textContent('#results-brief'), await page.textContent('#results-brief'));
    assert.ok(!asked.join().includes('letters') && !other.url().includes('letters'), 'and never reaches a server or stays in the address');
    await other.goto(`${base}/#search?field=Law&goal=x&budget=lots`);
    assert.ok(await other.isVisible('#home'), 'a broken link opens the landing page');
    await other.close();
    await page.selectOption('#task', 'translation');
    await page.waitForSelector('text=sample-translation-small');
    assert.match(await page.textContent('#reading-note'), /You chose/);
    await page.click('#change');
    assert.ok(await page.isVisible('#step2'));
    assert.equal(await page.inputValue('#ram'), '16');
    assert.deepEqual(errors, []);
    await page.close();
  }));
  // The real client, with Hugging Face replaced by canned replies.
  const page = await open();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  let down = true; const urls = [];
  await page.route('https://huggingface.co/**', (route) => {
    urls.push(route.request().url());
    if (down) return route.abort();
    const pipeline_tag = new URL(route.request().url()).searchParams.get('pipeline_tag');
    if (!pipeline_tag) return route.fulfill({ status: 500, body: '' }); // File lists fail, and the results still stand.
    const model = (id, total) => ({ id, pipeline_tag, tags: ['license:mit'], downloads: 9000, safetensors: { parameters: { F32: total }, total } });
    return route.fulfill({ json: [model('example/<img src=x>', 1e8), model('example/small', 1e8), model('example/huge', 90e9)], headers: { 'access-control-allow-origin': '*' } });
  });
  await page.goto(`http://127.0.0.1:${real.address().port}`);
  await fill(page, { field: 'Beekeeping', goal: 'Find objects in photos of secretname', privacy: 'device', budget: 'free' });
  await page.click('#find');
  await page.waitForSelector('text=Hugging Face could not be reached');
  assert.ok(await page.isVisible('#step2'));
  down = false;
  assert.equal(await page.locator('#ask .thinking, #results .thinking').count(), 0, 'a failed search stops the lights');
  await page.click('#find');
  await page.waitForSelector('.model');
  assert.equal(await page.locator('.model').count(), 1, 'unsafe names and models that do not fit are left out');
  assert.ok(!(await page.isVisible('#demo')));
  assert.ok(urls.length && !urls.join().includes('secretname'), 'the goal text is not sent');
  // A model we have tested shows its score and its own answers.
  await page.unroute('https://huggingface.co/**');
  let release;
  const hold = () => { held = new Promise((r) => { release = r; }); };
  let held;
  hold();
  await page.route('https://huggingface.co/**', async (route) => { await held; if (!route.request().url().includes('pipeline_tag')) return route.abort(); await route.fulfill({ headers: { 'access-control-allow-origin': '*' }, json: ['Qwen/Qwen3-4B-GGUF', 'example/untested'].map((id) => (
    { id, pipeline_tag: 'text-generation', tags: ['conversational', 'license:mit'], downloads: 9000, gguf: { total: 4e9 } })) }); });
  await page.reload();
  await fill(page, { goal: 'Draft letters' });
  await page.click('#find');
  // The lights run while the search does, in the button and then on the results page.
  await page.waitForSelector('#find .lights.ring');
  assert.ok(await page.getByRole('button', { name: 'Searching models' }).isVisible());
  release();
  await page.waitForSelector('.model');
  assert.equal(await page.locator('#ask .thinking, #results .thinking').count(), 0);
  const searched = await page.textContent('#searched');
  hold();
  await page.selectOption('#task', 'translation');
  await page.waitForSelector('#searched .lights.spiral');
  await page.click('#change');
  assert.equal(await page.textContent('#find'), 'Find models', 'leaving a search puts the button back');
  await page.goForward();
  assert.equal(await page.textContent('#searched'), searched, 'and the last results are still described');
  release();
  await page.selectOption('#task', 'write');
  await page.waitForSelector('.see');
  assert.equal(await page.locator('.model').first().locator('h2').textContent(), 'Qwen3-4B-GGUF');
  assert.equal(await page.locator('#results').getByText('Not tested yet').count(), 1);
  await page.click('.see');
  await page.waitForSelector('#answers[open]');
  assert.equal(await page.locator('#answers-list li').count(), 12);
  assert.match(await page.textContent('#answers-title'), /of 12 correct/);
  await page.keyboard.press('Escape');
  assert.ok(!(await page.isVisible('#answers')));
  await page.click('text=Read its writing');
  assert.equal(await page.locator('#samples-list li').count(), 3);
  assert.match(await page.textContent('#samples-about'), /words a second/);
  await noOverflow(page);
  await page.keyboard.press('Escape');
  assert.ok(!(await page.isVisible('#samples')));
  assert.deepEqual(errors, []);
  console.log('Browser tests passed');
} finally {
  await browser.close();
  app.close(); real.close();
}
