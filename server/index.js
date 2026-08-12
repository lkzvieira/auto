/**
 * Review Radar - HTTP server.
 *
 * Dependency-free: Node's built-in http module serves both the JSON API and the
 * static front-end in public/.
 */

import http from 'node:http';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { searchPlaces, getPlaceReviews, hasApiKey, PlacesError } from './places.js';
import { analyzeReviews } from './analyze.js';
import { composeReview } from './compose.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = path.join(__dirname, '..', 'public');

loadDotEnv(path.join(__dirname, '..', '.env'));

const PORT = Number(process.env.PORT) || 3000;
const HOST = process.env.HOST || '0.0.0.0';
const MAX_BODY_BYTES = 1_000_000;

/** Minimal KEY=value .env reader so no dotenv dependency is needed. */
function loadDotEnv(file) {
  if (!fs.existsSync(file)) return;
  for (const rawLine of fs.readFileSync(file, 'utf8').split('\n')) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eq = line.indexOf('=');
    if (eq === -1) continue;
    const key = line.slice(0, eq).trim();
    const value = line.slice(eq + 1).trim().replace(/^["']|["']$/g, '');
    if (key && process.env[key] === undefined) process.env[key] = value;
  }
}

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.png': 'image/png',
  '.woff2': 'font/woff2',
};

function sendJson(res, status, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
    'Cache-Control': 'no-store',
  });
  res.end(body);
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > MAX_BODY_BYTES) {
        reject(Object.assign(new Error('Request body too large'), { status: 413 }));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      const raw = Buffer.concat(chunks).toString('utf8');
      if (!raw) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(Object.assign(new Error('Invalid JSON body'), { status: 400 }));
      }
    });
    req.on('error', reject);
  });
}

async function serveStatic(req, res, pathname) {
  const relative = pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, '');
  const target = path.join(PUBLIC_DIR, relative);

  // Never serve outside public/.
  if (!target.startsWith(PUBLIC_DIR)) {
    res.writeHead(403).end('Forbidden');
    return;
  }

  try {
    const data = await fsp.readFile(target);
    res.writeHead(200, {
      'Content-Type': MIME[path.extname(target)] ?? 'application/octet-stream',
      'Content-Length': data.length,
    });
    res.end(data);
  } catch {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Not found');
  }
}

async function handleApi(req, res, url) {
  const { pathname } = url;

  if (req.method === 'GET' && pathname === '/api/health') {
    return sendJson(res, 200, {
      ok: true,
      googleConfigured: hasApiKey(),
      source: hasApiKey() ? 'google' : 'demo',
    });
  }

  // GET /api/search?q=cafe%20aurora
  if (req.method === 'GET' && pathname === '/api/search') {
    const q = (url.searchParams.get('q') ?? '').trim();
    if (!q) return sendJson(res, 400, { error: 'Provide a place name with ?q=' });

    const result = await searchPlaces(q, {
      languageCode: url.searchParams.get('language') || undefined,
      regionCode: url.searchParams.get('region') || undefined,
      source: url.searchParams.get('source') || undefined,
    });
    return sendJson(res, 200, result);
  }

  // GET /api/places/:id -> place + reviews + analysis
  const placeMatch = pathname.match(/^\/api\/places\/([^/]+)$/);
  if (req.method === 'GET' && placeMatch) {
    const placeId = decodeURIComponent(placeMatch[1]);
    const result = await getPlaceReviews(placeId, {
      languageCode: url.searchParams.get('language') || undefined,
    });
    return sendJson(res, 200, {
      ...result,
      analysis: analyzeReviews(result.reviews),
      notice:
        result.source === 'google'
          ? 'The Google Places API returns at most 5 reviews per place. The analysis below covers only those.'
          : null,
    });
  }

  // POST /api/analyze  { reviews: [...] }
  if (req.method === 'POST' && pathname === '/api/analyze') {
    const body = await readJsonBody(req);
    if (!Array.isArray(body.reviews)) {
      return sendJson(res, 400, { error: 'Body must be { "reviews": [...] }' });
    }
    return sendJson(res, 200, { analysis: analyzeReviews(body.reviews) });
  }

  // POST /api/compose { placeName, rating, points, ... }
  if (req.method === 'POST' && pathname === '/api/compose') {
    const body = await readJsonBody(req);
    return sendJson(res, 200, composeReview(body));
  }

  return sendJson(res, 404, { error: `No route for ${req.method} ${pathname}` });
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host ?? 'localhost'}`);

  try {
    if (url.pathname.startsWith('/api/')) {
      await handleApi(req, res, url);
      return;
    }
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      return sendJson(res, 405, { error: 'Method not allowed' });
    }
    await serveStatic(req, res, url.pathname);
  } catch (error) {
    const status = error instanceof PlacesError ? error.status : (error.status ?? 500);
    if (status >= 500) console.error('[review-radar]', error);
    if (!res.headersSent) {
      sendJson(res, status, { error: error.message ?? 'Unexpected server error' });
    } else {
      res.end();
    }
  }
});

server.listen(PORT, HOST, () => {
  const mode = hasApiKey()
    ? 'Google Places API'
    : 'demo data (set GOOGLE_MAPS_API_KEY for live places)';
  console.log(`Review Radar listening on http://localhost:${PORT}  -  source: ${mode}`);
});

export { server };
