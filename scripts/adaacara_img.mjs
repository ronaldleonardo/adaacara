// Kecilkan poster acara jadi WebP lokal, sekali, lalu di-cache.
// Alasan: poster asli dari CDN sumber rata-rata 240-330 KB. Satu homepage
// bisa 8-13 MB, nggak masuk akal buat kuota HP di Indonesia.
//
// Dua ukuran, karena satu ukuran nggak cukup:
//   - <hash>.webp     640px  -> kartu di daftar (ringan)
//   - <hash>-lg.webp  1200px -> gambar besar di halaman detail (tajam)
// Dulu cuma 640px dan dipakai juga buat gambar besar: di HP kelihatan pecah.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import sharp from 'sharp';

const SITE = '/root/adaacara';
const API = 'http://192.168.18.4:8100/v1/events?limit=200';
const OUT_DIR = path.join(SITE, 'public/img/ev');
const MAP_FILE = path.join(SITE, 'public/data/img-map.json');

const SIZES = [
  { suffix: '', width: 640, quality: 72 },
  { suffix: '-lg', width: 1200, quality: 76 },
];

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

// Poster acara tambahan (sumber resmi) juga ikut dikompres, supaya halaman detail
// nggak tiba-tiba menarik gambar 1 MB dari CDN orang.
let tambahan = [];
try {
  const arr = JSON.parse(fs.readFileSync(path.join(SITE, 'public/data/extra-events.json'), 'utf8'));
  if (Array.isArray(arr)) tambahan = arr;
} catch {
  tambahan = [];
}

const urls = [
  ...new Set(
    [...events.map((e) => e.image), ...tambahan.map((e) => e.image)].filter(
      (u) => typeof u === 'string' && /^https?:\/\//.test(u),
    ),
  ),
];
let baru = 0;
let dilewati = 0;
let gagal = 0;

const ada = (p) => fs.existsSync(p) && fs.statSync(p).size > 1000;

for (const url of urls) {
  const hash = crypto.createHash('sha1').update(url).digest('hex').slice(0, 16);
  const entri = { thumb: `/img/ev/${hash}.webp`, large: `/img/ev/${hash}-lg.webp` };

  if (ada(path.join(OUT_DIR, `${hash}.webp`)) && ada(path.join(OUT_DIR, `${hash}-lg.webp`))) {
    map[url] = entri;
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
    for (const s of SIZES) {
      await sharp(buf)
        .rotate()
        .resize({ width: s.width, withoutEnlargement: true })
        .webp({ quality: s.quality })
        .toFile(path.join(OUT_DIR, `${hash}${s.suffix}.webp`));
    }
    map[url] = entri;
    baru += 1;
  } catch (e) {
    gagal += 1;
    delete map[url];
    console.error(`[img] gagal ${url.slice(0, 70)}: ${e.message}`);
  }
}

fs.writeFileSync(MAP_FILE, JSON.stringify(map));

// ---------------------------------------------------------------
// Sampul tipografi untuk acara yang sumbernya nggak punya poster.
// Tanpa ini halaman detailnya kosong dan kartunya beda sendiri di daftar.
// ---------------------------------------------------------------
const GEN_FILE = path.join(SITE, 'public/data/gen-covers.json');
let gen = {};
try {
  gen = JSON.parse(fs.readFileSync(GEN_FILE, 'utf8'));
} catch {
  gen = {};
}

const esc = (t) =>
  String(t || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

const bungkus = (teks, maks) => {
  const kata = String(teks || '').split(/\s+/);
  const baris = [];
  let kini = '';
  for (const k of kata) {
    if ((kini + ' ' + k).trim().length > maks && kini) {
      baris.push(kini);
      kini = k;
    } else {
      kini = (kini + ' ' + k).trim();
    }
  }
  if (kini) baris.push(kini);
  return baris.slice(0, 4);
};

const daftarGen = [
  ...events.filter((e) => !e.image).map((e) => ({
    slug: e.slug, judul: e.title, tanggal: e.start_datetime, venue: e.venue?.name, kota: e.city,
  })),
  ...tambahan.filter((e) => !e.image).map((e) => ({
    slug: e.slug, judul: e.title, tanggal: e.start_datetime, venue: e.venue?.name, kota: e.city,
  })),
];

for (const e of daftarGen) {
  if (!e.slug) continue;
  const nama = `gen-${e.slug.replace(/[^a-z0-9-]/gi, '').slice(0, 60)}.webp`;
  const keluar = path.join(OUT_DIR, nama);
  const tanggal = new Date(e.tanggal);
  const tgl = isNaN(tanggal) ? '' : tanggal.toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Jakarta' });
  const judulBaris = bungkus(e.judul, 26);
  const tspan = judulBaris.map((b, i) => `<tspan x="72" dy="${i === 0 ? 0 : 62}">${esc(b)}</tspan>`).join('');

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="675" viewBox="0 0 1200 675">
    <defs>
      <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#231a16"/>
        <stop offset="1" stop-color="#3d2a20"/>
      </linearGradient>
    </defs>
    <rect width="1200" height="675" fill="url(#g)"/>
    <rect x="0" y="0" width="14" height="675" fill="#e8590c"/>
    <text x="72" y="150" fill="#e8590c" font-family="Helvetica, Arial, sans-serif" font-size="26" font-weight="700" letter-spacing="4">ADAACARA</text>
    <text x="72" y="300" fill="#fff7f0" font-family="Helvetica, Arial, sans-serif" font-size="54" font-weight="700">${tspan}</text>
    <text x="72" y="580" fill="#f0c9ad" font-family="Helvetica, Arial, sans-serif" font-size="28">${esc(tgl)}</text>
    <text x="72" y="622" fill="#c9a08a" font-family="Helvetica, Arial, sans-serif" font-size="24">${esc(e.venue || '')}${e.kota ? ' · ' + esc(e.kota) : ''}</text>
  </svg>`;

  try {
    await sharp(Buffer.from(svg)).webp({ quality: 78 }).toFile(keluar);
    gen[e.slug] = `/img/ev/${nama}`;
  } catch (err) {
    console.error(`[img] sampul gagal ${e.slug}: ${err.message}`);
  }
}
fs.writeFileSync(GEN_FILE, JSON.stringify(gen));
if (daftarGen.length) console.log(`[img] ${daftarGen.length} sampul tipografi dibuat`);

let total = 0;
for (const f of fs.readdirSync(OUT_DIR)) {
  total += fs.statSync(path.join(OUT_DIR, f)).size;
}
console.log(
  `[img] baru ${baru}, dilewati ${dilewati}, gagal ${gagal}, ` +
    `total ${(total / 1024 / 1024).toFixed(1)} MB di ${OUT_DIR}`,
);
