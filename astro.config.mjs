import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

const SITE = 'https://adaacara.id';
const API = (process.env.ADAACARA_API_BASE || 'http://192.168.18.4:8100').replace(/\/+$/, '');
const buildStamp = new Date().toISOString();
const DAY = 86400000;

// Halaman kategori label lama (/jakarta/musik/, /jakarta/kreatif/, /jakarta/pendidikan/)
// tetap hidup supaya URL lama nggak 404, tapi di-noindex dan nggak boleh masuk sitemap.
// Daftar ini harus sama dengan CATEGORY_ALIAS di src/lib/events.ts.
const ALIAS_CATEGORY_SLUGS = new Set(['musik', 'kreatif', 'pendidikan', 'teknologi']);

// Peta URL -> updated_at event, dan daftar slug yang halamannya noindex.
// Diambil sekali saat build. Kalau backend mati, fallback ke build stamp (situs tetap build).
let updatedAt = {};
// Slug event yang halamannya di-noindex (lihat src/pages/e/[slug].astro): dibatalkan,
// quality_score <60, atau lewat >30 hari. Sitemap harus pakai predikat yang SAMA,
// kalau nggak, sitemap minta dirayapi URL yang justru kita lepas dari indeks.
let noindexSlugs = new Set();
// Bulan Jakarta yang halamannya noindex karena tipis (<3 acara mendatang).
// Predikatnya harus sama dengan src/pages/jakarta/[bulan].astro: acara Jakarta,
// satu pementasan = satu kartu (kolaps by series_key), yang sudah lewat dibuang.
let thinMonths = new Set();
const MIN_BULAN = 3;
try {
  const res = await fetch(`${API}/v1/events`, { signal: AbortSignal.timeout(15000) });
  const body = await res.json();
  const events = Array.isArray(body?.data) ? body.data : [];
  const now = Date.now();
  for (const e of events) {
    const slug = typeof e?.slug === 'string' ? e.slug.trim() : '';
    if (!slug) continue;
    const iso = (() => {
      const raw = e?.updated_at;
      if (typeof raw !== 'string' || !raw.trim()) return buildStamp;
      const d = new Date(raw);
      return isNaN(d.getTime()) ? buildStamp : d.toISOString();
    })();
    updatedAt[`${SITE}/e/${slug}/`] = iso;
    const end = new Date(e?.end_datetime || e?.start_datetime || '');
    const daysPast = isNaN(end.getTime()) ? 0 : (now - end.getTime()) / DAY;
    const qs = typeof e?.quality_score === 'number' ? e.quality_score : null;
    if (e?.status === 'cancelled' || (qs !== null && qs < 60) || daysPast > 30) noindexSlugs.add(slug);
  }

  // Halaman bulanan: hitung kartu per bulan untuk acara Jakarta mendatang,
  // satu pementasan (series_key) = satu kartu, sama seperti jakartaShows().
  const kartu = new Map();
  for (const e of events) {
    if (!/^jakarta\b/i.test(String(e?.city || '').trim())) continue;
    const startIso = String(e?.start_datetime || '');
    const start = new Date(startIso);
    if (isNaN(start.getTime())) continue;
    const end = new Date(e?.end_datetime || e?.start_datetime || '');
    if (!isNaN(end.getTime()) && end.getTime() < now) continue;
    const kunci = e?.series_key
      ? `series:${e.series_key}`
      : `${String(e?.title || '').toLowerCase()}|${String(e?.venue?.name || '').toLowerCase()}`;
    const ada = kartu.get(kunci);
    if (!ada || start.getTime() < new Date(ada).getTime()) kartu.set(kunci, startIso);
  }
  const perBulan = new Map();
  for (const startIso of kartu.values()) {
    // monthKey = 7 karakter pertama timestamp sumber, persis seperti lib/events.ts.
    const key = startIso.slice(0, 7);
    perBulan.set(key, (perBulan.get(key) || 0) + 1);
  }
  thinMonths = new Set([...perBulan.entries()].filter(([, n]) => n < MIN_BULAN).map(([k]) => k));
} catch {
  // diam: sitemap tetap jalan pakai buildStamp
}

export default defineConfig({
  site: SITE,
  compressHTML: true,
  devToolbar: { enabled: false },
  integrations: [
    sitemap({
      // Event yang halamannya noindex (dibatalkan / kualitas <60 / lewat >30 hari)
      // dikeluarkan dari sitemap. Halamannya tetap 200, cuma dilepas dari indeks
      // dan dari sitemap supaya sinyalnya nggak bertentangan.
      filter: (page) => {
        // Halaman 404 bukan halaman yang dirayapi. Tanpa baris ini @astrojs/sitemap
        // mendaftarkannya seperti halaman biasa.
        if (/\/404\/?$/.test(page)) return false;
        const m = page.match(/\/e\/([^/]+)\/?$/);
        if (m && noindexSlugs.has(m[1])) return false;
        const cat = page.match(/\/jakarta\/([a-z0-9-]+)\/?$/);
        if (cat && ALIAS_CATEGORY_SLUGS.has(cat[1])) return false;
        // Halaman bulan tipis: noindex di halamannya, jadi jangan diminta dirayapi.
        const bln = page.match(/\/jakarta\/(\d{4}-\d{2})\/?$/);
        if (bln && thinMonths.has(bln[1])) return false;
        return true;
      },
      serialize(item) {
        if (!item.url.endsWith('/')) item.url += '/';
        // lastmod = kapan datanya terakhir berubah, BUKAN kapan build terakhir.
        // Dulu semua URL pakai buildStamp setiap jam -> 70 URL "berubah" tiap jam, itu sampah sinyal.
        item.lastmod = updatedAt[item.url] || buildStamp;
        return item;
      },
    }),
  ],
  build: {
    format: 'file',
  },
  server: {
    host: '0.0.0.0',
    port: 8086,
    allowedHosts: ['adaacara.id', 'www.adaacara.id', 'mia.ronaldleonardo.com'],
  },
});
