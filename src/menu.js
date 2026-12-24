const params = new URLSearchParams(location.search);
const table = params.get('table');
const language = document.querySelector('#language');
const picker = language.closest('.language');
const options = document.querySelector('#language-options');
const choices = [...options.querySelectorAll('button')];
const labels = {
  fr: {
    review: 'Donner votre avis',
    language: 'Langue',
    table: 'Table',
    explore: 'Explorer la carte',
    categories: 'Catégories',
    search: 'Rechercher',
    placeholder: 'Rechercher un plat, un ingrédient…',
    searchLabel: 'Rechercher dans la carte',
    empty: 'Aucun résultat. Essayez un autre ingrédient.',
    top: 'Retour en haut ↑',
  },
  en: {
    review: 'Leave a review',
    language: 'Language',
    table: 'Table',
    explore: 'Explore the menu',
    categories: 'Categories',
    search: 'Search',
    placeholder: 'Search for a dish or ingredient…',
    searchLabel: 'Search the menu',
    empty: 'No results. Try another ingredient.',
    top: 'Back to top ↑',
  },
  ar: {
    review: 'شاركنا رأيك',
    language: 'اللغة',
    table: 'طاولة',
    explore: 'تصفّح القائمة',
    categories: 'الأصناف',
    search: 'بحث',
    placeholder: 'ابحث عن طبق أو مكوّن…',
    searchLabel: 'البحث في القائمة',
    empty: 'لا توجد نتائج. جرّب مكوّنًا آخر.',
    top: 'العودة إلى الأعلى ↑',
  },
};

const search = document.querySelector('#search');
const toggle = document.querySelector('nav button');
const sections = [...document.querySelectorAll('section')];
const links = [...document.querySelectorAll('nav a')];
const rail = document.querySelector('.links');
const header = document.querySelector('header');
const navigation = document.querySelector('nav');
let stickyHeight = 0;

function measureBars() {
  const top = header.offsetHeight;
  const tabs = toggle.offsetWidth ? navigation.offsetHeight : 0;
  stickyHeight = top + tabs;
  document.documentElement.style.setProperty('--bar-height', top + 'px');
  document.documentElement.style.setProperty('--tabs-height', tabs + 'px');
  highlight();
}
const normalize = (s) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f\u064b-\u065f]/g, '')
    .replace(/œ/g, 'oe');

// Cache the initial French text so switching back needs no network request.
const translated = [...document.querySelectorAll('[data-en]')];
for (const element of translated) element.dataset.fr = element.textContent;

function setLanguage(lang) {
  const t = labels[lang];
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  const active = choices.find((choice) => choice.lang === lang);
  for (const choice of choices) choice.setAttribute('aria-pressed', String(choice === active));
  language.querySelector('span').textContent = active.textContent;
  language.setAttribute('aria-label', t.language + ' · ' + active.textContent);
  options.setAttribute('aria-label', t.language);
  picker.hidden = false;
  document.querySelector('.review span').textContent = t.review;
  if (/^[1-9]\d{0,3}$/.test(table)) {
    const number = document.querySelector('#table');
    number.hidden = false;
    number.textContent = t.table + ' ' + table;
  }
  document.querySelector('nav').setAttribute('aria-label', t.categories);
  document.querySelector('nav h2').textContent = t.explore;
  toggle.setAttribute('aria-label', t.search);
  search.placeholder = t.placeholder;
  search.setAttribute('aria-label', t.searchLabel);
  document.querySelector('#empty').textContent = t.empty;
  document.querySelector('footer a').textContent = t.top;
  for (const element of translated) element.textContent = element.dataset[lang];
  for (const link of links) link.removeAttribute('aria-current');
  filterMenu();
}

function showLanguages(open) {
  language.setAttribute('aria-expanded', String(open));
  options.hidden = !open;
}

language.addEventListener('click', () => showLanguages(options.hidden));
document.addEventListener('click', (event) => {
  if (!picker.contains(event.target)) showLanguages(false);
});
document.addEventListener('focusin', (event) => {
  if (!picker.contains(event.target)) showLanguages(false);
});
picker.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && !options.hidden) {
    showLanguages(false);
    language.focus();
  }
  if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
    event.preventDefault();
    showLanguages(true);
    const index = choices.indexOf(event.target);
    const next =
      event.key === 'ArrowDown' ? index + 1 : index <= 0 ? choices.length - 1 : index - 1;
    choices[next % choices.length].focus();
  }
});

options.addEventListener('click', (event) => {
  const choice = event.target.closest('button');
  if (!choice) return;
  const lang = choice.lang;
  showLanguages(false);
  language.focus({ preventScroll: true });
  if (lang === document.documentElement.lang) return;
  try {
    localStorage.setItem('royal-menu-language', lang);
  } catch {}
  if (params.has('lang')) {
    const url = new URL(location.href);
    url.searchParams.set('lang', lang);
    try {
      history.replaceState(history.state, '', url);
    } catch {}
  }
  // A translated description may wrap onto more lines. Keep the same dish in view.
  const current =
    scrollY > 0 &&
    [...document.querySelectorAll('section h2, .menu-item')].find((item) => {
      const rect = item.getBoundingClientRect();
      return rect.top < innerHeight && rect.bottom > stickyHeight;
    });
  const previousTop = current && current.getBoundingClientRect().top;
  search.value = '';
  setLanguage(lang);
  if (current) window.scrollBy(0, current.getBoundingClientRect().top - previousTop);
});

function highlight() {
  const visible = sections.filter((s) => !s.hidden);
  const atEnd = scrollY + innerHeight >= document.documentElement.scrollHeight - 2;
  const current = atEnd
    ? visible.at(-1)
    : visible.filter((s) => s.getBoundingClientRect().top <= stickyHeight + 32).at(-1) ||
      visible[0];
  for (const link of links) {
    if (link.hash === '#' + current?.id) {
      if (link.hasAttribute('aria-current')) continue;
      link.setAttribute('aria-current', 'location');
      rail.scrollLeft +=
        link.getBoundingClientRect().left -
        rail.getBoundingClientRect().left +
        (link.offsetWidth - rail.clientWidth) / 2;
    } else link.removeAttribute('aria-current');
  }
}
function filterMenu() {
  const query = normalize(search.value.trim());
  sections.forEach((section) => {
    const items = [...section.querySelectorAll('.menu-item')];
    const category = normalize(section.querySelector('h2').textContent + ' ');
    items.forEach(
      (item) => (item.hidden = !normalize(category + item.textContent).includes(query)),
    );
    section.hidden = items.every((item) => item.hidden);
  });
  document.querySelector('#empty').hidden = sections.some((s) => !s.hidden);
  highlight();
}
search.addEventListener('input', filterMenu);
toggle.onclick = () => {
  const open = search.classList.toggle('open');
  toggle.setAttribute('aria-expanded', String(open));
  if (open) {
    search.scrollIntoView();
    search.focus({ preventScroll: true });
  } else {
    search.value = '';
    filterMenu();
  }
};
links.forEach(
  (link) =>
    (link.onclick = () => {
      search.value = '';
      search.classList.remove('open');
      toggle.setAttribute('aria-expanded', 'false');
      filterMenu();
    }),
);
window.addEventListener('scroll', highlight, { passive: true });
window.addEventListener('resize', measureBars);
if ('ResizeObserver' in window) {
  const observer = new ResizeObserver(measureBars);
  observer.observe(header);
  observer.observe(navigation);
}
let preferred;
try {
  preferred = localStorage.getItem('royal-menu-language');
} catch {}
const initial = [params.get('lang'), preferred, 'fr'].find((lang) => Object.hasOwn(labels, lang));
setLanguage(initial);
measureBars();
