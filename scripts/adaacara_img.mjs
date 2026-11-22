// Kecilkan poster acara jadi WebP lokal, sekali, lalu di-cache.
// Alasan: poster asli dari CDN sumber rata-rata 240-330 KB. Satu homepage
// bisa 8-13 MB, nggak masuk akal buat kuota HP di Indonesia.
//
// Dua ukuran, karena satu ukuran nggak cukup:
//   - <hash>.webp     640px  -> kartu di daftar (ringan)
//   - <hash>-lg.webp  1200px -> gambar besar di halaman detail (tajam)
// Dulu cuma 640px dan dipakai juga buat gambar besar: di HP kelihatan pecah.
//
// Sejak 22 Nov 2026 script ini mengikuti paginasi next_cursor. Dulu cuma
// /v1/events?limit=200, jadi poster 600+ acara di luar halaman 1 masih hotlink
// CDN Megatix (240-330 KB per halaman detail). Karena rebuild.sh membungkus
// script ini dengan timeout 300 detik, unduhan dibatasi per run
// (IMG_MAX_UNDUH, default 400 file) dan ada batas waktu (IMG_BUDGET_MS,
// default 220 detik). Sisa yang belum keburu diunduh dicatat di
// public/data/img-state.json, dan rebuild.sh menjadikan angka itu alasan
// rebuild berikutnya supaya backfill jalan sendiri tiap jam sampai habis.
// Urutan prioritas = acara mendatang terdekat dulu.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import sharp from 'sharp';

const SITE = '/root/adaacara';
const API = 'http://192.168.18.4:8100/v1/events';
const OUT_DIR = path.join(SITE, 'public/img/ev');
const MAP_FILE = path.join(SITE, 'public/data/img-map.json');
const STATE_FILE = path.join(SITE, 'public/data/img-state.json');

const MAX_UNDUH = Number(process.env.IMG_MAX_UNDUH || 400);
const BUDGET_MS = Number(process.env.IMG_BUDGET_MS || 220000);
const MULAI = Date.now();

const SIZES = [
  { suffix: '', width: 640, quality: 72 },
  { suffix: '-lg', width: 1200, quality: 76 },
];

fs.mkdirSync(OUT_DIR, { recursive: true });
fs.mkdirSync(path.dirname(MAP_FILE), { recursive: true });

// ---------------------------------------------------------------
// Ambil SEMUA event: ikuti next_cursor sampai has_more=false.
// Pengaman: maksimal 20 halaman dan stop kalau cursor balik halaman
// yang sama (backend regresi), sama seperti loader di src/lib/events.ts.
// ---------------------------------------------------------------
const semua = new Map();
let cursor = null;
let halaman = 0;
try {
  for (let i = 0; i < 20; i += 1) {
    const u = `${API}?limit=200${cursor ? `&cursor=${encodeURIComponent(cursor)}` : ''}`;
    const r = await fetch(u, { signal: AbortSignal.timeout(60000) });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    const j = await r.json();
    const data = j.data || j.events || [];
    halaman += 1;
    const sebelum = semua.size;
    for (const e of data) if (e && typeof e.id === 'string' && !semua.has(e.id)) semua.set(e.id, e);
    if (!j.has_more || !j.next_cursor) break;
    if (semua.size === sebelum) break; // cursor mandek: halaman sama
    cursor = j.next_cursor;
  }
} catch (e) {
  if (semua.size === 0) {
    console.error(`[img] API gagal (${e.message}), pakai peta lama kalau ada`);
    process.exit(0);
  }
  console.error(`[img] paginasi berhenti di halaman ${halaman}: ${e.message}`);
}
const events = [...semua.values()];
console.log(`[img] ${events.length} event dari ${halaman} halaman API`);

let map = {};
if (fs.existsSync(MAP_FILE)) {
  try {
    map = JSON.parse(fs.readFileSync(MAP_FILE, 'utf8'));
  } catch {
    map = {};
  }
}
// Rapikan peta lama: versi awal script menyimpan string (cuma 640px), dan ada
// entri yang isinya bukan objek sama sekali. Loader menerima keduanya, tapi
// bentuk seragam lebih gampang diperiksa: {thumb, large}.
for (const [url, v] of Object.entries(map)) {
  if (typeof v === 'string') {
    map[url] = { thumb: v, large: v.replace(/\.webp$/, '-lg.webp') };
  } else if (!v || typeof v !== 'object' || !v.thumb || !v.large) {
    delete map[url];
  }
}

// URL yang sudah dicoba berkali-kali tapi hasilnya nggak layak (404 terus,
// atau gambar sumbernya cuma 1x1 piksel). Tanpa daftar ini "pending" nggak
// pernah jadi 0 dan rebuild jalan tiap jam selamanya.
let gagalLog = {};
if (fs.existsSync(STATE_FILE)) {
  try {
    gagalLog = JSON.parse(fs.readFileSync(STATE_FILE, 'utf8')).gagal || {};
  } catch {
    gagalLog = {};
  }
}
const BATAS_COBA = 2;

// Poster acara tambahan (sumber resmi) juga ikut dikompres, supaya halaman detail
// nggak tiba-tiba menarik gambar 1 MB dari CDN orang.
let tambahan = [];
try {
  const arr = JSON.parse(fs.readFileSync(path.join(SITE, 'public/data/extra-events.json'), 'utf8'));
  if (Array.isArray(arr)) tambahan = arr;
} catch {
  tambahan = [];
}

// Prioritas: acara mendatang terdekat dulu (itu yang halamannya paling sering
// dibuka dan yang masuk beranda), acara lewat paling belakang. Tambahan resmi
// didahulukan karena biasanya acara unggulan.
const kini = Date.now();
const waktu = (e) => {
  const t = Date.parse(e?.start_datetime || '');
  return Number.isNaN(t) ? Number.MAX_SAFE_INTEGER : t;
};
const mendatang = (e) => waktu(e) >= kini;
const urut = (arr) =>
  [...arr].sort((a, b) => {
    const am = mendatang(a) ? 0 : 1;
    const bm = mendatang(b) ? 0 : 1;
    if (am !== bm) return am - bm;
    return waktu(a) - waktu(b);
  });

const sumber = [...urut(tambahan), ...urut(events)];
const urls = [
  ...new Set(
    sumber
      .map((e) => e.image)
      .filter((u) => typeof u === 'string' && /^https?:\/\//.test(u)),
  ),
];
let baru = 0;
let dilewati = 0;
let gagal = 0;
let ditunda = 0;

const ada = (p) => fs.existsSync(p) && fs.statSync(p).size > 1000;

for (const url of urls) {
  const hash = crypto.createHash('sha1').update(url).digest('hex').slice(0, 16);
  const entri = { thumb: `/img/ev/${hash}.webp`, large: `/img/ev/${hash}-lg.webp` };

  if (ada(path.join(OUT_DIR, `${hash}.webp`)) && ada(path.join(OUT_DIR, `${hash}-lg.webp`))) {
    map[url] = entri;
    dilewati += 1;
    continue;
  }

  // Batas per run: satu build nggak boleh kelamaan (timeout 300 detik).
  // Yang belum keburu diunduh dibiarkan tanpa entri peta -> halaman memakai
  // poster asli sampai rebuild berikutnya mengambilnya.
  if (baru >= MAX_UNDUH || Date.now() - MULAI > BUDGET_MS) {
    ditunda += 1;
    continue;
  }

  // Sudah dicoba beberapa kali dan tetap nggak layak: jangan diulang terus,
  // kalau tidak status pending nggak pernah selesai.
  if ((gagalLog[url] || 0) >= BATAS_COBA) {
    ditunda += 1;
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
    // Hasil di bawah 1 KB = gambar sumbernya kosong/1x1 piksel. Jangan dipakai:
    // kartu jadi kotak putih. Halaman lebih baik pakai poster asli/placeholder.
    if (!ada(path.join(OUT_DIR, `${hash}.webp`)) || !ada(path.join(OUT_DIR, `${hash}-lg.webp`))) {
      throw new Error('hasil terlalu kecil (gambar sumber kosong)');
    }
    map[url] = entri;
    baru += 1;
  } catch (e) {
    gagal += 1;
    delete map[url];
    // Hasil kosong/terlalu kecil itu permanen: nggak perlu dicoba berulang.
    const permanen = /terlalu kecil/.test(e.message);
    gagalLog[url] = (gagalLog[url] || 0) + (permanen ? BATAS_COBA : 1);
    console.error(`[img] gagal ${url.slice(0, 70)}: ${e.message}`);
  }
}

fs.writeFileSync(MAP_FILE, JSON.stringify(map));

// Status backfill poster: dibaca rebuild.sh. Kalau masih ada sisa, rebuild
// berikutnya tetap jalan walau data backend nggak berubah, jadi unduhan
// nyicil sendiri tiap jam sampai habis tanpa perlu campur tangan manual.
const sisa = urls.filter((u) => {
  const hash = crypto.createHash('sha1').update(u).digest('hex').slice(0, 16);
  const sudah = ada(path.join(OUT_DIR, `${hash}.webp`)) && ada(path.join(OUT_DIR, `${hash}-lg.webp`));
  return !sudah && (gagalLog[u] || 0) < BATAS_COBA;
}).length;
fs.writeFileSync(
  STATE_FILE,
  JSON.stringify({
    urls: urls.length,
    mapped: Object.keys(map).length,
    pending: sisa,
    ditolak: Object.keys(gagalLog).length,
    event: events.length,
    gagal: gagalLog,
    updated_at: new Date().toISOString(),
  }),
);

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

// Poster yang sumbernya divonis nggak layak (1x1 piksel / 404 berulang) tidak
// masuk peta, tapi URL-nya masih ada di data event. Loader menganggapnya tanpa
// poster, jadi di sini juga harus dapat sampul tipografi, kalau tidak halaman
// detailnya cuma kotak kosong.
const tanpaPoster = (e) => {
  const img = typeof e.image === 'string' ? e.image.trim() : '';
  if (!img) return true;
  if (!/^https?:\/\//i.test(img)) return true;
  return (gagalLog[img] || 0) >= BATAS_COBA;
};

const daftarGen = [
  ...events.filter(tanpaPoster).map((e) => ({
    slug: e.slug, judul: e.title, tanggal: e.start_datetime, venue: e.venue?.name, kota: e.city,
  })),
  ...tambahan.filter(tanpaPoster).map((e) => ({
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
let jumlahFile = 0;
for (const f of fs.readdirSync(OUT_DIR)) {
  total += fs.statSync(path.join(OUT_DIR, f)).size;
  jumlahFile += 1;
}
console.log(
  `[img] baru ${baru}, dilewati ${dilewati}, gagal ${gagal}, ditunda ${ditunda}, ` +
    `peta ${Object.keys(map).length}/${urls.length} URL, ` +
    `${jumlahFile} file ${(total / 1024 / 1024).toFixed(1)} MB di ${OUT_DIR}, ` +
    `${Math.round((Date.now() - MULAI) / 1000)} detik`,
);
