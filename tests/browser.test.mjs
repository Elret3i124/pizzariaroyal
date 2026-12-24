import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { chromium } from 'playwright-core';

const menu = JSON.parse(readFileSync('data/menu.json', 'utf8'));
const items = menu.flatMap((group) => group.items);
const address = process.env.SITE_URL || new URL('../dist/index.html', import.meta.url).href;

test('menu works on mobile and desktop in all three languages', { timeout: 90000 }, async (t) => {
  const browser = await chromium.launch({ channel: 'chrome' });
  t.after(() => browser.close());
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  page.setDefaultTimeout(10000);
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('response', (r) => {
    if (r.status() >= 400) errors.push(r.url());
  });

  const url = new URL(address);
  url.searchParams.set('table', '7');
  await page.goto(url.href);
  await page.evaluate(() =>
    Promise.all(
      [...document.images].map((image) => {
        image.loading = 'eager';
        return image.decode();
      }),
    ),
  );
  assert.match(await page.locator('#table').innerText(), /7$/);
  assert.match(
    await page.locator('.review').getAttribute('href'),
    /^https:\/\/search\.google\.com\/local\/writereview/,
  );

  for (const lang of ['fr', 'ar', 'en']) {
    await page.click('#language');
    await page.click('#language-options [lang="' + lang + '"]');
    await page.evaluate(() => document.fonts.ready);
    assert.equal(await page.getAttribute('html', 'dir'), lang === 'ar' ? 'rtl' : 'ltr');
    assert.deepEqual(
      await page.locator('section h2').allTextContents(),
      menu.map((s) => s.title[lang]),
    );
    assert.deepEqual(
      await page.locator('.menu-item h3').allTextContents(),
      items.map((i) => i.name[lang]),
    );
    assert.deepEqual(
      await page.locator('.price span').allTextContents(),
      items.flatMap((i) => i.prices.map((price) => price + 'DT')),
    );
    for (const width of [320, 390, 689, 1280]) {
      await page.setViewportSize({ width, height: 844 });
      assert(
        await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
        lang + ' at ' + width,
      );
      assert(
        await page.evaluate(() =>
          [...document.querySelectorAll('.pizza-prices')].every((group) => {
            const center = (span) => {
              const box = span.getBoundingClientRect();
              return box.left + box.width / 2;
            };
            const price = group.querySelectorAll('.price span');
            return [...group.querySelectorAll('.sizes span')].every(
              (label, i) => Math.abs(center(label) - center(price[i])) < 2,
            );
          }),
        ),
      );
    }
    await page.setViewportSize({ width: 390, height: 844 });
    await page.click('nav button');
    await page.fill('#search', 'missing-dish-999');
    assert(await page.isVisible('#empty'));
    await page.fill('#search', items[0].name[lang]);
    assert(await page.isVisible('.menu-item'));
    await page.click('nav a[href="#libanais"]');
    assert.equal(await page.locator('.menu-item:visible').count(), items.length);
    const bar = await page.locator('header').boundingBox();
    const nav = await page.locator('nav').boundingBox();
    const section = await page.locator('#libanais').boundingBox();
    assert.equal(bar.y, 0);
    assert(Math.abs(nav.y - bar.height) < 2);
    assert(section.y >= nav.y + nav.height - 1);
    await page.reload();
    assert.equal(await page.getAttribute('html', 'lang'), lang);
    await page.click('footer a');
  }
  assert.deepEqual(errors, []);
});
