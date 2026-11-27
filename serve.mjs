// serve.mjs — static server untuk adaacara.id (output Astro format: file).
// Tugas yang tidak bisa dilakukan Cloudflare Tunnel sendiri:
//   1. http  -> https  (301, kalau origin masih lihat scheme asli)
//   2. www   -> apex   (301, satu host saja yang diindeks)
//   3. /x.html -> /x/  (301, file build mentah jangan jadi URL publik)
//   4. catat 404 ke .404.log supaya kelihatan URL apa yang diambil Googlebot
// Canonical situs ini pakai trailing slash, jadi /blora/ TIDAK diubah ke /blora.
import http from 'node:http';
import { readFile, stat, appendFile } from 'node:fs/promises';
import { extname, join, normalize, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(process.env.DIST || join(HERE, 'dist'));
const PORT = Number(process.env.PORT || 8086);
const HOST = process.env.HOST || '0.0.0.0';
const APEX = (process.env.APEX || 'adaacara.id').toLowerCase();
const LOG404 = join(HERE, '.404.log');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.ics': 'text/calendar; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.ico': 'image/x-icon',
  '.gif': 'image/gif',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.pdf': 'application/pdf',
};

function safePath(pathname) {
  let p;
  try { p = decodeURIComponent(pathname); } catch { return null; }
  if (p.includes('\0')) return null;
  const norm = normalize(p).replace(/^(\.\.[/\\])+/, '');
  if (norm.startsWith('..') || p.split('/').includes('..')) return null;
  return norm;
}

async function anyFile(base) {
  const tanpaSlash = base.replace(/\/+$/, '');
  for (const cand of [base, join(base, 'index.html'), `${tanpaSlash}.html`, `${base}.html`]) {
    try {
      const s = await stat(cand);
      if (s.isFile()) return cand;
    } catch {}
  }
  return null;
}

function catat404(path, ua) {
  const baris = `${new Date().toISOString()}\t${path}\t${(ua || '-').slice(0, 120)}\n`;
  appendFile(LOG404, baris).catch(() => {});
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  let path = url.pathname;

  const proto = req.headers['x-forwarded-proto'] || '';
  const rawHost = (req.headers.host || '').split(',')[0].trim();

  if (proto === 'http') {
    res.writeHead(301, { Location: `https://${rawHost}${path}${url.search}` });
    return res.end();
  }

  if (APEX && rawHost.toLowerCase() === `www.${APEX}`) {
    res.writeHead(301, { Location: `https://${APEX}${path}${url.search}` });
    return res.end();
  }

  // File build mentah tidak pernah jadi URL publik. /blora.html -> /blora/
  if (path.toLowerCase().endsWith('.html')) {
    let clean = path.slice(0, -5);
    if (clean.endsWith('/index')) clean = clean.slice(0, -6) || '/';
    if (clean !== '/' && !clean.endsWith('/')) clean += '/';
    res.writeHead(301, { Location: clean + url.search });
    return res.end();
  }

  // URL tanpa garis miring di akhir disamakan ke bentuk canonical (/blora -> /blora/).
  // Hanya untuk path tanpa ekstensi; file .xml/.json/.ics/.svg dibiarkan apa adanya.
  if (path.length > 1 && !path.endsWith('/') && !extname(path)) {
    const kandidat = await anyFile(join(ROOT, path.replace(/^\//, '')));
    if (kandidat) {
      res.writeHead(301, { Location: path + '/' + url.search });
      return res.end();
    }
  }

  let rel = safePath(path);
  if (rel === null) {
    res.writeHead(400, { 'Content-Type': 'text/plain' });
    return res.end('Bad Request');
  }
  if (rel === '' || rel === '/') rel = 'index.html';
  let file = await anyFile(join(ROOT, rel.replace(/^\//, '')));
  if (!file) {
    catat404(path, req.headers['user-agent']);
    file = await anyFile(join(ROOT, '404'));
    if (!file) {
      res.writeHead(404, { 'Content-Type': 'text/plain' });
      return res.end('Not Found');
    }
    res.writeHead(404, { 'Content-Type': MIME[extname(file)] || 'text/html; charset=utf-8' });
    return res.end(await readFile(file));
  }
  const body = await readFile(file);
  const ext = extname(file).toLowerCase();
  res.writeHead(200, {
    'Content-Type': MIME[ext] || 'application/octet-stream',
    'Cache-Control': ext === '.html' ? 'no-cache' : 'public, max-age=3600',
    'X-Robots-Tag': 'index, follow',
  });
  res.end(body);
});

server.listen(PORT, HOST, () => {
  console.log(`serve.mjs: ${ROOT} on http://${HOST}:${PORT} (apex=${APEX})`);
});
