import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

const SITE = 'https://adaacara.id';
const API = (process.env.ADAACARA_API_BASE || 'http://192.168.18.4:8100').replace(/\/+$/, '');
const buildStamp = new Date().toISOString();
const DAY = 86400000;

// Peta URL -> updated_at event, dan daftar slug yang sudah lewat >30 hari.
// Diambil sekali saat build. Kalau backend mati, fallback ke build stamp (situs tetap build).
let updatedAt = {};
let deadSlugs = new Set();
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
    if (!isNaN(end.getTime()) && now - end.getTime() > 30 * DAY) deadSlugs.add(slug);
  }
} catch {
  // diam: sitemap tetap jalan pakai buildStamp
}

export default defineConfig({
  site: SITE,
  compressHTML: true,
  devToolbar: { enabled: false },
  integrations: [
    sitemap({
      // Event yang sudah lewat >30 hari dikeluarkan dari sitemap. Halamannya tetap ada,
      // tapi di-noindex (lihat BaseLayout) dan nggak perlu dirayapi terus.
      filter: (page) => {
        const m = page.match(/\/e\/([^/]+)\/?$/);
        return !(m && deadSlugs.has(m[1]));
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
