// Writes ready-made HTML for every public page, plus robots.txt and (once the domain is known) sitemap.xml.
import fs from 'node:fs/promises';
import { loadEnv } from 'vite';
import { render, headHtml, publicRoutes } from '../dist-ssr/entry-server.js';

const out = process.env.CW_OUT_DIR || 'dist';
const site = (loadEnv('production', process.cwd()).VITE_SITE_URL ?? '').replace(/\/+$/, '');
// Preload the critical Latin fonts so headings do not jump when they arrive.
// Hindi (Devanagari) loads on demand: the browser only fetches it when Hindi text is shown.
const assets = await fs.readdir(`${out}/assets`);
// The home page uses one font for everything; the other pages also use it, for the header and footer.
const [jost, ...others] = [/^jost-latin-wght-normal.*\.woff2$/, /^figtree-latin-wght-normal.*\.woff2$/, /^noto-sans-latin-wght-normal.*\.woff2$/]
  .map((re) => assets.find((f) => re.test(f)));
const preload = (route) => (route === '/' ? [jost] : [jost, ...others]).filter(Boolean)
  .map((f) => `<link rel="preload" href="/assets/${f}" as="font" type="font/woff2" crossorigin>`).join('\n    ');
const template = await fs.readFile(`${out}/index.html`, 'utf8');

for (const route of [...publicRoutes, '/404']) {
  const body = await render(route);
  const html = template.replace('<html lang="en">', `<html lang="en" data-route="${route}">`)
    .replace('<!--head-->', () => `${preload(route)}\n    ${headHtml(route)}`).replace('<!--app-->', () => body);
  await fs.writeFile(route === '/' ? `${out}/index.html` : `${out}${route}.html`, html);
}

// The admin area renders in the browser only: an empty, unindexed shell (the server sends it for /admin/*).
await fs.writeFile(`${out}/admin.html`, template.replace('<html lang="en">', '<html lang="en" data-route="/admin">')
  .replace('<!--head-->', '<title>Admin | Computer World</title>\n    <meta name="robots" content="noindex, nofollow">').replace('<!--app-->', ''));

await fs.writeFile(`${out}/robots.txt`, `User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /api/\n${site ? `Sitemap: ${site}/sitemap.xml\n` : ''}`);
if (site) {
  const urls = publicRoutes.map((r) => `  <url><loc>${site}${r}</loc></url>`).join('\n');
  await fs.writeFile(`${out}/sitemap.xml`, `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`);
} else console.log('VITE_SITE_URL is not set: skipped sitemap.xml and canonical links.');
await fs.rm('dist-ssr', { recursive: true });
console.log(`Prerendered ${publicRoutes.length} pages.`);
