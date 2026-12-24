import { readFileSync, writeFileSync, mkdirSync, cpSync, statSync } from 'node:fs';
import { renderPage } from './render.mjs';

const text = (path) => readFileSync(path, 'utf8');
const menu = JSON.parse(text('data/menu.json'));
const page = renderPage(text('src/index.html'), menu);
const css = text('src/menu.css');

// Check every local asset before producing a deployment.
const assets = [
  ...Array.from(page.matchAll(/(?:src|href)="([^"#]+)"/g), (m) => m[1]),
  ...Array.from(css.matchAll(/url\("([^"]+)"\)/g), (m) => m[1]),
];
for (const asset of assets) {
  if (asset.startsWith('https://')) continue;
  const dir = ['menu.css', 'menu.js'].includes(asset) ? 'src' : 'public';
  if (!statSync(dir + '/' + asset).isFile()) throw Error('Missing asset: ' + asset);
}
mkdirSync('dist', { recursive: true });
cpSync('public', 'dist', { recursive: true });
writeFileSync('dist/index.html', page);
writeFileSync('dist/menu.css', css);
writeFileSync('dist/menu.js', text('src/menu.js'));
console.log('Built ' + menu.flatMap((s) => s.items).length + ' dishes in dist/');
