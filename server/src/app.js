import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import compression from 'compression';
import express from 'express';
import helmet from 'helmet';
import { config } from './config.js';
import { errorHandler, notFound } from './lib/http.js';
import { measure } from './lib/metrics.js';
import { adminRoutes } from './routes/admin.js';
import { publicRoutes } from './routes/public.js';

/** SHA-256 hashes of the small inline scripts React leaves in the prerendered pages, so CSP can allow exactly those. */
function inlineScriptHashes(dir) {
  const hashes = new Set();
  if (!fs.existsSync(dir)) return [];
  for (const f of fs.readdirSync(dir).filter((n) => n.endsWith('.html'))) {
    const html = fs.readFileSync(path.join(dir, f), 'utf8');
    for (const m of html.matchAll(/<script(?![^>]*\bsrc=)(?![^>]*application\/ld\+json)[^>]*>([\s\S]*?)<\/script>/g)) {
      hashes.add(`'sha256-${crypto.createHash('sha256').update(m[1]).digest('base64')}'`);
    }
  }
  return [...hashes];
}

/**
 * State-changing requests must come from this site's own pages. Browsers send Origin on every POST,
 * so a request from another site (or a form on it) is turned away here even before CSRF and cookies are checked.
 */
function sameOrigin(req, res, next) {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
  const origin = req.get('origin');
  if (origin) {
    let host;
    try { host = new URL(origin).host; } catch { host = null; }
    const allowed = host && (host === req.get('host') || (config.publicUrl && origin === config.publicUrl));
    if (!allowed) return res.status(403).json({ ok: false, error: { code: 'forbidden_origin', message: 'Requests from other sites are not accepted' } });
  }
  // Bodies must be JSON. A form on another site can only send form or text types, which are refused here.
  // The one exception is a product photo; another site cannot send image types either without asking first (CORS preflight).
  const photo = req.path === '/admin/products/photo' && req.is(['image/webp', 'image/jpeg']);
  if (req.get('content-type') && !photo && !req.is('application/json')) {
    return res.status(415).json({ ok: false, error: { code: 'invalid', message: 'Send JSON' } });
  }
  next();
}

export function createApp({ clientDir = config.clientDir, log = true } = {}) {
  const app = express();
  app.disable('x-powered-by');
  // cloudflared (or another proxy on this machine) connects from loopback; trust only that for the visitor's address and HTTPS flag.
  app.set('trust proxy', 'loopback');
  app.set('etag', 'strong');
  app.use(measure);

  app.use(helmet({
    contentSecurityPolicy: {
      useDefaults: false,
      directives: {
        'default-src': ["'self'"],
        'script-src': ["'self'", ...inlineScriptHashes(clientDir)],
        'style-src': ["'self'", "'unsafe-inline'"],
        'img-src': ["'self'", 'data:'],
        'font-src': ["'self'", 'data:'], // Vite inlines the smallest font subsets as data: URLs
        'connect-src': ["'self'"],
        'object-src': ["'none'"],
        'base-uri': ["'self'"],
        'form-action': ["'self'"],
        'frame-ancestors': ["'none'"],
        'upgrade-insecure-requests': config.production ? [] : null,
      },
    },
    // HSTS only makes sense once a permanent HTTPS domain is configured.
    strictTransportSecurity: config.production && config.publicUrl.startsWith('https:') ? { maxAge: 15552000 } : false,
    crossOriginEmbedderPolicy: false,
    referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
  }));
  app.use((req, res, next) => { res.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=()'); next(); });
  app.use(compression());

  if (log) {
    app.use((req, res, next) => {
      const start = process.hrtime.bigint();
      // Path only: query strings and bodies may contain customer details.
      res.on('finish', () => {
        if (req.path.startsWith('/api/') || res.statusCode >= 400) {
          console.log(`${req.method} ${req.path} ${res.statusCode} ${Number(process.hrtime.bigint() - start) / 1e6 | 0}ms`);
        }
      });
      next();
    });
  }

  const api = express.Router();
  // A product list from Excel is the one large request; it still needs a signed-in admin.
  api.use('/admin/products/import', express.json({ limit: '1mb' }));
  api.use(express.json({ limit: '32kb' }));
  api.use(sameOrigin);
  api.use((req, res, next) => { res.set('Cache-Control', 'no-store'); res.set('X-Robots-Tag', 'noindex'); next(); });
  api.use('/admin', adminRoutes());
  api.use(publicRoutes());
  api.use(notFound);
  api.use(errorHandler);
  app.use('/api', api);

  if (config.publicUrl) {
    app.get('/sitemap.xml', (req, res) => {
      const pages = ['/', '/epson-service-center', '/hp-service-center', '/book-appointment', '/track-service'];
      res.type('application/xml').send(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${pages.map((p) => `  <url><loc>${config.publicUrl}${p}</loc></url>`).join('\n')}\n</urlset>\n`);
    });
  }

  app.use('/uploads', express.static(config.uploadDir, { index: false, redirect: false, immutable: true, maxAge: '1y' }));

  if (fs.existsSync(clientDir)) {
    // `root` matters: without it Express answers 404 for a path with a dot folder in it, and releases live in ~/.computer-world.
    const html = (file) => (req, res) => res.set('Cache-Control', 'no-cache').sendFile(file, { root: path.resolve(clientDir) });
    // The admin area is a client-side app: always the same shell, never indexed.
    app.get(['/admin', '/admin/*rest'], (req, res, next) => { res.set('X-Robots-Tag', 'noindex, nofollow'); next(); }, html('admin.html'));
    app.use(express.static(clientDir, {
      extensions: ['html'],
      index: 'index.html',
      setHeaders(res, file) {
        res.set('Cache-Control', file.includes(`${path.sep}assets${path.sep}`) ? 'public, max-age=31536000, immutable' : 'no-cache');
      },
    }));
    app.use((req, res) => res.status(404).set('Cache-Control', 'no-cache').sendFile('404.html', { root: path.resolve(clientDir) }));
  } else {
    app.use((req, res) => res.status(404).type('text').send('The website has not been built yet. Run: npm run build'));
  }
  // Errors outside /api (a bad static path, for example).
  app.use((err, req, res, next) => { void next; console.error('[error]', err.message); res.status(err.status || 500).type('text').send('Error'); });
  return app;
}
