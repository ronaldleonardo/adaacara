import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

const SITE = 'https://adaacara.id';
const API = (process.env.ADAACARA_API_BASE || 'http://192.168.18.4:8100').replace(/\/+$/, '');
const buildStamp = new Date().toISOString();

// Halaman kategori label lama (/jakarta/musik/, /jakarta/kreatif/, /jakarta/pendidikan/)
// tetap hidup supaya URL lama nggak 404, tapi di-noindex dan nggak boleh masuk sitemap.
// Daftar ini harus sama dengan CATEGORY_ALIAS di src/lib/events.ts.
const ALIAS_CATEGORY_SLUGS = new Set(['musik', 'kreatif', 'pendidikan', 'teknologi']);

// URL lama yang masih mengumpulkan impresi di Google tapi sekarang 404 karena acaranya
// sudah tidak ada di katalog (brief Atlas 26 Nov, FIX 3: MCR 473 impresi, Homelife 305,
// Pesta Juara 143, semuanya 0 klik). Dibangun sebagai halaman redirect ke halaman yang
// paling relevan, bukan 404 kosong, supaya link equity lama tidak dibuang. Di build
// statis Astro menulis meta refresh + canonical + noindex (preview tidak bisa kirim
// status 301 sendiri); kalau slug-nya muncul lagi di feed, entry dibuang otomatis
// supaya tidak bentrok dengan halaman acara asli.
const REDIRECT_LAMA = {
  'my-chemical-romance-live-in-jakarta-2026': '/jakarta/konser/',
  'homelife-expo-indonesia-jakarta-2026-11-25': '/e/homelife-expo-indonesia-2026-jakarta-2026-11-25/',
  'pesta-juara-semarang-semarang-2026-11-21': '/semarang/',
  // 7 Des: pengunjung HP minta URL ini 6x sejak 1 Des. Acaranya masih ada, cuma
  // slug berubah (venue jadi Solo), dan pencarian dari slug lama 0 hasil.
  'lounge-asia-jakarta-meetup-easy-english-jakarta-bekasi-2026-12-10':
    '/e/lounge-asia-jakarta-meetup-easy-english-jakarta-solo-2026-12-10/',
  // 11 permintaan sejak 1 Des, acara sudah tidak ada di feed (Jan 2027). Antar ke hub kota.
  'risk-banking-frontline-roles-jakarta-2027-01-19': '/jakarta/',
};
let redirects = Object.fromEntries(
  Object.entries(REDIRECT_LAMA).map(([slug, target]) => [`/e/${slug}/`, target]),
);

// Peta URL -> updated_at event.
// Diambil sekali saat build. Kalau backend mati, fallback ke build stamp (situs tetap build).
let updatedAt = {};
// Slug event yang halamannya noindex TIDAK dihitung di sini lagi. Alasan (P82): feed kadang
// mengirim satu slug dua baris (id beda, mis. rave-royale x jetlag qs 95 + qs 55), lalu loader
// membangun SATU halaman dari baris terbaik (qs 95) sementara filter di sini melihat baris
// qs 55 dan membuang URL-nya dari sitemap. Halaman indexable hilang dari sitemap.
// Satu sumber kebenaran sekarang: /root/tools/sitemap_prune.py membaca <meta robots> hasil
// build dan membuang yang noindex. Halaman tetap 200, sinyal noindex vs sitemap konsisten.
// Ambil SEMUA halaman API lewat next_cursor, sama seperti loader (src/lib/events.ts).
// Dulu config cuma mengambil halaman pertama (?limit=200) yang isinya didominasi Bali,
// jadi dari data build cuma terlihat 1 acara Jakarta. Akibatnya November (41 acara di
// halamannya) dianggap bulan tipis dan dibuang dari sitemap padahal halamannya indexable.
async function ambilSemuaEvent() {
  const json = async (url) => {
    const res = await fetch(url, {
      headers: { accept: 'application/json' },
      signal: AbortSignal.timeout(20000),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res.json();
  };
  const url = (p) => `${API}/v1/events?${new URLSearchParams(p).toString()}`;
  const semua = new Map();
  const tambah = (arr) => {
    for (const e of arr || []) if (e && typeof e.id === 'string' && !semua.has(e.id)) semua.set(e.id, e);
  };

  const pertama = await json(url({ limit: '200' }));
  tambah(pertama?.data);
  let cursor = pertama?.next_cursor;
  for (let i = 0; pertama?.has_more && cursor && i < 20; i += 1) {
    const lanjut = await json(url({ limit: '200', cursor }));
    const sebelum = semua.size;
    tambah(lanjut?.data);
    if (semua.size === sebelum) break; // cursor balik halaman yang sama: stop
    cursor = lanjut?.next_cursor;
    if (!lanjut?.has_more) break;
  }
  return [...semua.values()];
}

try {
  const events = await ambilSemuaEvent();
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
    // Slug ini hidup lagi di feed: halaman acara asli akan dibangun di path yang sama,
    // jadi redirect lamanya dibuang (dua route dengan path sama = build gagal).
    delete redirects[`/e/${slug}/`];
  }
} catch {
  // diam: sitemap tetap jalan pakai buildStamp
}

export default defineConfig({
  site: SITE,
  compressHTML: true,
  // Halaman redirect URL lama (lihat REDIRECT_LAMA). Statis: isinya meta refresh +
  // canonical + noindex, jadi tidak boleh ikut sitemap; filternya di bawah.
  redirects,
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
        // Halaman redirect URL lama (REDIRECT_LAMA) bukan halaman untuk diindeks.
        if (Object.keys(redirects).some((p) => page === `${SITE}${p}` || page === `${SITE}${p.slice(0, -1)}`)) return false;
        const cat = page.match(/\/jakarta\/([a-z0-9-]+)\/?$/);
        if (cat && ALIAS_CATEGORY_SLUGS.has(cat[1])) return false;
        // Halaman bulan tipis TIDAK disaring di sini lagi. Predikat "tipis" hidup di
        // src/pages/jakarta/[bulan].astro; menghitungnya ulang dari data build pernah
        // bikin dua versi kebenaran (November 41 acara tetap dibuang karena config cuma
        // lihat halaman 1 API). Sekarang satu sumber: /root/tools/sitemap_prune.py
        // membaca <meta robots> hasil build dan membuang yang noindex, jadi mustahil
        // ada halaman noindex yang lolos atau halaman indexable yang hilang.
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
