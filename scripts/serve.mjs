import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname } from 'node:path';
import { renderPage } from './render.mjs';

const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.jpg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
};

async function preview(path) {
  if (path === 'index.html') {
    const template = await readFile('src/index.html', 'utf8');
    const sections = JSON.parse(await readFile('data/menu.json', 'utf8'));
    return renderPage(template, sections);
  }
  if (path === 'menu.js' || path === 'menu.css') return readFile('src/' + path);
  return readFile('public/' + path);
}

const server = createServer(async (req, res) => {
  const path = new URL(req.url, 'http://localhost').pathname.slice(1) || 'index.html';
  if (!/^(?:(?:fonts|images)\/)?[\w-]+\.[\w]+$/.test(path) || !types[extname(path)]) {
    res.writeHead(404).end();
    return;
  }
  try {
    const content = await preview(path);
    res.writeHead(200, { 'Content-Type': types[extname(path)], 'Cache-Control': 'no-store' });
    res.end(content);
  } catch (error) {
    console.error(error.message);
    res.writeHead(error.code === 'ENOENT' ? 404 : 500, { 'Content-Type': 'text/plain' });
    res.end(error.message);
  }
});
server.listen(Number(process.env.PORT || 4173), '127.0.0.1', () => {
  console.log('Preview on http://127.0.0.1:' + server.address().port + '/');
});
