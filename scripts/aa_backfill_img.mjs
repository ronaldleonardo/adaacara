// Unduh poster hasil temuan aa_img_backfill.py lalu kecilkan jadi dua ukuran WebP.
// Keluarannya public/data/img-slug.json: slug -> { thumb, large }.
// Dipakai src/lib/events.ts untuk menimpa poster fallback dari Atlas.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import sharp from 'sharp';

const SITE = '/root/adaacara';
const SRC = '/tmp/aa_backfill.json';
const OUT = path.join(SITE, 'public/img/ev');
const PETA = path.join(SITE, 'public/data/img-slug.json');

const daftar = JSON.parse(fs.readFileSync(SRC, 'utf8'));
fs.mkdirSync(OUT, { recursive: true });

let peta = {};
try { peta = JSON.parse(fs.readFileSync(PETA, 'utf8')); } catch { peta = {}; }

let baru = 0, gagal = 0;
for (const it of daftar) {
  try {
    const r = await fetch(it.og, {
      headers: { 'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/131.0 Safari/537.36' },
      signal: AbortSignal.timeout(30000),
    });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    const buf = Buffer.from(await r.arrayBuffer());
    if (buf.length < 4000) throw new Error(`kecil ${buf.length}`);
    const hash = crypto.createHash('sha1').update(it.og).digest('hex').slice(0, 16);
    const kecil = path.join(OUT, `${hash}.webp`);
    const besar = path.join(OUT, `${hash}-lg.webp`);
    await sharp(buf).resize({ width: 640, withoutEnlargement: true }).webp({ quality: 72 }).toFile(kecil);
    await sharp(buf).resize({ width: 1200, withoutEnlargement: true }).webp({ quality: 76 }).toFile(besar);
    peta[it.slug] = { thumb: `/img/ev/${hash}.webp`, large: `/img/ev/${hash}-lg.webp` };
    baru += 1;
    console.log('ok', it.slug.slice(0, 50), `${Math.round(buf.length / 1024)} KB`);
  } catch (e) {
    gagal += 1;
    console.log('gagal', it.slug.slice(0, 50), e.message);
  }
}

fs.writeFileSync(PETA, JSON.stringify(peta, null, 1));
console.log(`poster baru ${baru} | gagal ${gagal} | total peta ${Object.keys(peta).length}`);
