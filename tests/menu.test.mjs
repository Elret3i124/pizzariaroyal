import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { renderPage, validateMenu } from '../scripts/render.mjs';

const menu = JSON.parse(readFileSync('data/menu.json', 'utf8'));
const template = readFileSync('src/index.html', 'utf8');

test('renders one section per category and a price for each size', () => {
  const html = renderPage(template, menu);
  const items = menu.flatMap((category) => category.items);
  assert.equal(html.match(/class="menu-item"/g).length, items.length);
  assert.equal(html.match(/<section id=/g).length, menu.length);
  assert.deepEqual(
    [...html.matchAll(/<span>([\d.]+)DT<\/span>/g)].map((m) => Number(m[1])),
    items.flatMap((item) => item.prices),
  );
  for (const { id } of menu) assert.ok(html.includes('href="#' + id + '"'));
});

test('rejects duplicate sections and unsafe paths', () => {
  assert.throws(() => validateMenu([...menu, menu[0]]), /Duplicate/);
  assert.throws(() => validateMenu([{ ...menu[0], image: '../other.jpg' }]), /Invalid image/);
});

test('rejects missing translations and invalid or missing prices', () => {
  const category = menu.find((group) => group.sizes);
  const item = category.items[0];
  const check = (changes) => validateMenu([{ ...category, items: [{ ...item, ...changes }] }]);
  assert.throws(() => check({ name: { ...item.name, ar: '' } }), /Missing ar/);
  assert.throws(() => check({ prices: [1] }), /number of prices/);
  assert.throws(() => check({ prices: [1, -1] }), /Invalid price/);
});

test('escapes text in markup and translations', () => {
  const changed = structuredClone(menu);
  const name = changed[0].items[0].name;
  name.fr = '<b>Test & more</b>';
  name.en = 'A "quote"';
  const html = renderPage(template, changed);
  assert.ok(html.includes('&lt;b&gt;Test &amp; more&lt;/b&gt;'));
  assert.ok(html.includes('A &quot;quote&quot;'));
});
