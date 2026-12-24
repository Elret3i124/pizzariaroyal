import assert from 'node:assert/strict';

const locales = ['fr', 'ar', 'en'];

function checkText(value, field) {
  for (const locale of locales) {
    assert(
      typeof value?.[locale] === 'string' && value[locale].trim(),
      'Missing ' + locale + ' text for ' + field,
    );
  }
}

export function validateMenu(categories) {
  assert(Array.isArray(categories) && categories.length, 'No menu categories');
  const ids = new Set();
  for (const { id, title, shortTitle, image, items, sizes } of categories) {
    assert(typeof id === 'string' && /^[a-z][a-z0-9-]*$/.test(id), 'Invalid section ID');
    assert(!ids.has(id), 'Duplicate section ID: ' + id);
    ids.add(id);
    checkText(title, id);
    if (shortTitle !== undefined) checkText(shortTitle, id + ' navigation');
    assert(/^[a-z0-9_-]+\.(jpg|png|webp)$/.test(image), 'Invalid image for ' + id);
    if (sizes !== undefined) {
      assert(Array.isArray(sizes) && sizes.length === 2, 'Expected two sizes for ' + id);
      for (const size of sizes) checkText(size, id + ' size');
    }
    assert(Array.isArray(items) && items.length, 'No dishes in ' + id);
    for (const [i, item] of items.entries()) {
      const field = id + ' item ' + (i + 1);
      checkText(item.name, field);
      if (item.description !== undefined) checkText(item.description, field + ' ingredients');
      assert(
        Array.isArray(item.prices) && item.prices.length === (sizes?.length ?? 1),
        'Wrong number of prices for ' + field,
      );
      assert(
        item.prices.every((p) => Number.isFinite(p) && p > 0),
        'Invalid price for ' + field,
      );
    }
  }
}

function escapeHtml(text) {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

// Render French as real text. Other languages are available without a second request.
function translated(tag, { fr, ar, en }) {
  return `<${tag} data-ar="${escapeHtml(ar)}" data-en="${escapeHtml(en)}">${escapeHtml(fr)}</${tag}>`;
}

function dish(item, sizes) {
  const prices = item.prices.map((n) => `<span>${n}DT</span>`).join(' / ');
  const price = `<div class="price">${prices}</div>`;
  const group = sizes
    ? `<div class="pizza-prices">
          <div class="sizes">${sizes.map((size) => translated('span', size)).join(' / ')}</div>
          ${price}
        </div>`
    : price;
  return `    <div class="menu-item">
      <div class="item-info">
        ${translated('h3', item.name)}
        ${item.description ? translated('p', item.description) : ''}
      </div>
      ${group}
    </div>`;
}

function section({ id, title, image, sizes, items }, index) {
  return `<section id="${id}">
  ${translated('h2', title)}
  <img class="arch" src="images/${image}" alt="" loading="${index ? 'lazy' : 'eager'}">
  <div class="items">
${items.map((item) => dish(item, sizes)).join('\n')}
  </div>
</section>`;
}

export function renderPage(template, categories) {
  validateMenu(categories);
  const links = categories.map(
    ({ id, shortTitle, title, items }) =>
      `<a href="#${id}">${translated('bdi', shortTitle ?? title)} <span>${items.length}</span></a>`,
  );
  return template
    .replace('<!-- links -->', () => links.join('\n    '))
    .replace('<!-- menu -->', () => categories.map(section).join('\n\n'));
}
