// Kecilkan poster acara jadi WebP lokal, sekali, lalu di-cache.
// Alasan: poster asli dari CDN sumber rata-rata 240-330 KB. Satu homepage
// bisa 8-13 MB, nggak masuk akal buat kuota HP di Indonesia.
// Hasil: /img/ev/<hash>.webp (~40 KB), plus peta url -> path di img-map.json.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import sharp from 'sharp';

const SITE = '/root/adaacara';
const API = 'http://192.168.18.4:8100/v1/events?limit=200';
const OUT_DIR = path.join(SITE, 'public/img/ev');
const MAP_FILE = path.join(SITE, 'public/data/img-map.json');
const MAX_W = 640;
const QUALITY = 72;

fs.mkdirSync(OUT_DIR, { recursive: true });
fs.mkdirSync(path.dirname(MAP_FILE), { recursive: true });

const res = await fetch(API, { signal: AbortSignal.timeout(60000) });
if (!res.ok) {
  console.error(`[img] API ${res.status}, pakai peta lama kalau ada`);
  process.exit(0);
}
const payload = await res.json();
const events = payload.data || payload.events || [];

let map = {};
if (fs.existsSync(MAP_FILE)) {
  try {
    map = JSON.parse(fs.readFileSync(MAP_FILE, 'utf8'));
  } catch {
    map = {};
  }
}

const urls = [...new Set(events.map((e) => e.image).filter((u) => typeof u === 'string' && /^https?:\/\//.test(u)))];
let baru = 0;
let dilewati = 0;
let gagal = 0;

for (const url of urls) {
  const hash = crypto.createHash('sha1').update(url).digest('hex').slice(0, 16);
  const rel = `/img/ev/${hash}.webp`;
  const outPath = path.join(OUT_DIR, `${hash}.webp`);
  map[url] = rel;

  if (fs.existsSync(outPath) && fs.statSync(outPath).size > 1000) {
    dilewati += 1;
    continue;
  }

  try {
    const r = await fetch(url, {
      headers: { 'User-Agent': 'Mozilla/5.0' },
      signal: AbortSignal.timeout(30000),
    });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    const buf = Buffer.from(await r.arrayBuffer());
    await sharp(buf)
      .rotate()
      .resize({ width: MAX_W, withoutEnlargement: true })
      .webp({ quality: QUALITY })
      .toFile(outPath);
    baru += 1;
  } catch (e) {
    gagal += 1;
    delete map[url];
    console.error(`[img] gagal ${url.slice(0, 70)}: ${e.message}`);
  }
}

fs.writeFileSync(MAP_FILE, JSON.stringify(map));

let total = 0;
for (const f of fs.readdirSync(OUT_DIR)) {
  total += fs.statSync(path.join(OUT_DIR, f)).size;
}
console.log(
  `[img] baru ${baru}, dilewati ${dilewati}, gagal ${gagal}, ` +
    `total ${(total / 1024 / 1024).toFixed(1)} MB di ${OUT_DIR}`,
);
