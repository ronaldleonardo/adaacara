// Sampul Open Graph bawaan untuk halaman tanpa gambar sendiri (hub kota/kategori/
// bulan, /cari, /kirim). BaseLayout sudah menunjuk /images/og-default.png sejak
// lama, tapi filenya tidak pernah ada, jadi 39 halaman keluar tanpa og:image.
// Jalankan: node scripts/adaacara_og_default.mjs
import sharp from 'sharp';
import fs from 'node:fs';
import path from 'node:path';

const OUT = path.join(process.cwd(), 'public/images');
fs.mkdirSync(OUT, { recursive: true });

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#231a16"/>
      <stop offset="1" stop-color="#3d2a20"/>
    </linearGradient>
  </defs>
  <rect width="1200" height="630" fill="url(#g)"/>
  <rect x="0" y="0" width="14" height="630" fill="#e8590c"/>
  <circle cx="1010" cy="150" r="210" fill="#e8590c" opacity="0.10"/>
  <circle cx="1100" cy="470" r="150" fill="#e8590c" opacity="0.07"/>
  <text x="72" y="130" fill="#e8590c" font-family="Helvetica, Arial, sans-serif" font-size="30" font-weight="700" letter-spacing="7">ADAACARA</text>
  <text x="72" y="268" fill="#fff7f0" font-family="Helvetica, Arial, sans-serif" font-size="82" font-weight="700">
    <tspan x="72" dy="0">Ada acara apa</tspan>
    <tspan x="72" dy="94">hari ini?</tspan>
  </text>
  <text x="72" y="470" fill="#f0c9ad" font-family="Helvetica, Arial, sans-serif" font-size="32">Konser, teater, pameran, workshop, komunitas.</text>
  <text x="72" y="518" fill="#f0c9ad" font-family="Helvetica, Arial, sans-serif" font-size="32">Jakarta, Bandung, Bali, Surabaya, dan kota lain.</text>
  <text x="72" y="578" fill="#c9a08a" font-family="Helvetica, Arial, sans-serif" font-size="26" letter-spacing="2">adaacara.id</text>
</svg>`;

const png = await sharp(Buffer.from(svg)).png({ compressionLevel: 9, palette: true }).toBuffer();
const keluaran = path.join(OUT, 'og-default.png');
fs.writeFileSync(keluaran, png);
console.log(`[og] ${keluaran} ${(png.length / 1024).toFixed(1)} KB`);
