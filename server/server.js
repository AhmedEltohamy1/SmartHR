/* ==========================================================================
   SmartHR — Lightweight Node.js backend (zero dependencies)
   --------------------------------------------------------------------------
   - Serves the static front-end from the parent folder.
   - REST API backed by a real SQLite database (node:sqlite, built into Node 22+).
   - Fully free, offline, no accounts, no npm packages.

   Endpoints:
     GET    /api/health   -> { ok, ts }
     GET    /api/db       -> { data: <DB>|null, updatedAt }
     PUT    /api/db       -> body { data: <DB> }  (replace whole store)
     DELETE /api/db       -> wipe stored DB (next load reseeds)
   ========================================================================== */
'use strict';

const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');

const ROOT = path.resolve(__dirname, '..');        // the smarthr/ folder
const DATA_DIR = path.join(__dirname, 'data');
const DB_FILE = path.join(DATA_DIR, 'smarthr.db');
const PORT = Number(process.env.PORT) || 8787;
const HOST = process.env.HOST || '127.0.0.1';
const MAX_BODY = 25 * 1024 * 1024; // 25 MB

/* ------------------------------- Database -------------------------------- */
fs.mkdirSync(DATA_DIR, { recursive: true });
const db = new DatabaseSync(DB_FILE);
db.exec(`
  CREATE TABLE IF NOT EXISTS store (
    id         INTEGER PRIMARY KEY CHECK (id = 1),
    data       TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );
`);

/* -------------------------------- Helpers -------------------------------- */
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.otf': 'font/otf',
  '.txt': 'text/plain; charset=utf-8',
  '.csv': 'text/csv; charset=utf-8',
  '.map': 'application/json; charset=utf-8',
};

function setCors(res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, PUT, POST, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('Access-Control-Max-Age', '86400');
}

function sendJson(res, code, obj) {
  const body = JSON.stringify(obj);
  res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(body);
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on('data', (c) => {
      size += c.length;
      if (size > MAX_BODY) { reject(new Error('payload too large')); req.destroy(); return; }
      chunks.push(c);
    });
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}

/* ------------------------------ Static files ----------------------------- */
function serveStatic(req, res, pathname) {
  let rel = pathname === '/' ? '/index.html' : pathname;
  // prevent path traversal
  const filePath = path.join(ROOT, decodeURIComponent(rel));
  if (!filePath.startsWith(ROOT)) return sendJson(res, 403, { error: 'forbidden' });

  fs.stat(filePath, (err, stat) => {
    if (err || !stat.isFile()) {
      // SPA-ish fallback: unknown extension-less path -> index.html
      if (!path.extname(filePath)) {
        return fs.readFile(path.join(ROOT, 'index.html'), (e2, buf) => {
          if (e2) return sendJson(res, 404, { error: 'not found' });
          res.writeHead(200, { 'Content-Type': MIME['.html'], 'Cache-Control': 'no-cache' });
          res.end(buf);
        });
      }
      return sendJson(res, 404, { error: 'not found' });
    }
    const ext = path.extname(filePath).toLowerCase();
    const type = MIME[ext] || 'application/octet-stream';
    const cache = ['.html', '.js', '.css'].includes(ext) ? 'no-cache' : 'public, max-age=3600';
    res.writeHead(200, { 'Content-Type': type, 'Cache-Control': cache, 'Content-Length': stat.size });
    fs.createReadStream(filePath).pipe(res);
  });
}

/* -------------------------------- Server --------------------------------- */
const server = http.createServer(async (req, res) => {
  setCors(res);
  if (req.method === 'OPTIONS') { res.writeHead(204); return res.end(); }

  let url;
  try { url = new URL(req.url, `http://${req.headers.host || 'localhost'}`); }
  catch { return sendJson(res, 400, { error: 'bad url' }); }
  const p = url.pathname;

  /* ---- API ---- */
  if (p === '/api/health') {
    return sendJson(res, 200, { ok: true, ts: Date.now(), engine: 'sqlite' });
  }

  if (p === '/api/db') {
    try {
      if (req.method === 'GET') {
        const row = db.prepare('SELECT data, updated_at FROM store WHERE id = 1').get();
        return sendJson(res, 200, {
          data: row ? JSON.parse(row.data) : null,
          updatedAt: row ? row.updated_at : null,
        });
      }
      if (req.method === 'PUT' || req.method === 'POST') {
        const buf = await readBody(req);
        let parsed;
        try { parsed = JSON.parse(buf.toString('utf8') || '{}'); }
        catch { return sendJson(res, 400, { error: 'invalid JSON body' }); }
        const data = (parsed && parsed.data !== undefined) ? parsed.data : parsed;
        if (!data || !Array.isArray(data.employees)) {
          return sendJson(res, 400, { error: 'invalid payload: employees[] is required' });
        }
        const json = JSON.stringify(data);
        db.prepare(
          `INSERT INTO store (id, data, updated_at) VALUES (1, ?, ?)
           ON CONFLICT(id) DO UPDATE SET data = excluded.data, updated_at = excluded.updated_at`
        ).run(json, new Date().toISOString());
        return sendJson(res, 200, { ok: true, bytes: json.length });
      }
      if (req.method === 'DELETE') {
        db.prepare('DELETE FROM store WHERE id = 1').run();
        return sendJson(res, 200, { ok: true, cleared: true });
      }
      return sendJson(res, 405, { error: 'method not allowed' });
    } catch (e) {
      return sendJson(res, 500, { error: e.message });
    }
  }

  if (p.startsWith('/api/')) return sendJson(res, 404, { error: 'unknown endpoint' });

  /* ---- Static ---- */
  serveStatic(req, res, p);
});

server.on('error', (e) => {
  if (e.code === 'EADDRINUSE') {
    console.error(`\n[!] Port ${PORT} is already in use. Try: set PORT=8788 && node server/server.js\n`);
  } else {
    console.error('[!] Server error:', e.message);
  }
  process.exit(1);
});

server.listen(PORT, HOST, () => {
  console.log('\n============================================================');
  console.log('  SmartHR server is running (Node + SQLite)');
  console.log('------------------------------------------------------------');
  console.log(`  Website :  http://${HOST}:${PORT}/`);
  console.log(`  API     :  http://${HOST}:${PORT}/api/db`);
  console.log(`  Database:  ${DB_FILE}`);
  console.log('------------------------------------------------------------');
  console.log('  Open the URL in your browser. Press Ctrl+C to stop.');
  console.log('============================================================\n');
});
