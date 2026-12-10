// Ambil poster acara tambahan (extra-events.json) lalu simpan lokal, supaya
// halaman nggak hotlink ke CDN pihak lain dan nggak pecah kalau CDN ubah URL.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import sharp from 'sharp';

const SITE = '/root/adaacara';
const EXTRA = path.join(SITE, 'public/data/extra-events.json');
const OUT = path.join(SITE, 'public/img/ev');
const PETA = path.join(SITE, 'public/data/img-slug.json');

const acara = JSON.parse(fs.readFileSync(EXTRA, 'utf8'));
let peta = {};
try { peta = JSON.parse(fs.readFileSync(PETA, 'utf8')); } catch { peta = {}; }
fs.mkdirSync(OUT, { recursive: true });

let baru = 0;
for (const e of acara) {
  const url = (e.image || '').trim();
  if (!/^https?:\/\//i.test(url)) continue;
  if (peta[e.slug]) continue;
  try {
    const r = await fetch(url, {
      headers: { 'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/131.0 Safari/537.36' },
      signal: AbortSignal.timeout(30000),
    });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    const buf = Buffer.from(await r.arrayBuffer());
    if (buf.length < 8000) throw new Error(`kecil ${buf.length}`);
    const hash = crypto.createHash('sha1').update(url).digest('hex').slice(0, 16);
    await sharp(buf).resize({ width: 640, withoutEnlargement: true }).webp({ quality: 72 }).toFile(path.join(OUT, `${hash}.webp`));
    await sharp(buf).resize({ width: 1200, withoutEnlargement: true }).webp({ quality: 76 }).toFile(path.join(OUT, `${hash}-lg.webp`));
    peta[e.slug] = { thumb: `/img/ev/${hash}.webp`, large: `/img/ev/${hash}-lg.webp` };
    baru += 1;
    console.log('ok', e.slug, Math.round(buf.length / 1024) + ' KB');
  } catch (err) {
    console.log('gagal', e.slug, err.message);
  }
}
fs.writeFileSync(PETA, JSON.stringify(peta, null, 1));
console.log('poster lokal baru', baru, '| total', Object.keys(peta).length);
