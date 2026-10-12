import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

const buildStamp = new Date().toISOString();

export default defineConfig({
  site: 'https://adaacara.id',
  compressHTML: true,
  devToolbar: { enabled: false },
  integrations: [
    sitemap({
      // URL di sitemap dibikin sama persis dengan canonical (pakai trailing slash),
      // biar Google nggak lihat dua versi URL yang sama.
      serialize(item) {
        if (!item.url.endsWith('/')) item.url += '/';
        // lastmod = waktu build terakhir: sinyal kesegaran buat crawler.
        item.lastmod = buildStamp;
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