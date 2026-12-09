// Kartu OG bawaan: mark + wordmark + satu baris penjelas. Dipakai saat halaman
// tidak punya gambar sendiri (beranda, hub kota, halaman statis).
import fs from 'node:fs';
import sharp from 'sharp';

const OUT = '/root/adaacara/public/images/og-default.png';
const W = 1200;
const H = 630;

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <rect width="${W}" height="${H}" fill="#fffdf9"/>
  <rect x="0" y="0" width="${W}" height="8" fill="#e8501a"/>
  <g transform="translate(88 150) scale(2.6)">
    <rect width="64" height="64" rx="15" fill="#22160f"/>
    <path d="M12 50 L30.2 13 Q32 10 33.8 13 L52 50 L42.5 50 L32 23 L21.5 50 Z" fill="#e8501a"/>
    <path d="M32 27 Q33.2 34.7 41.5 37 Q33.2 39.3 32 47 Q30.8 39.3 22.5 37 Q30.8 34.7 32 27 Z" fill="#fffdf9"/>
  </g>
  <g transform="translate(700 96)">
    <rect x="0" y="0" width="412" height="132" rx="18" fill="#ffffff" stroke="#f0e4da" stroke-width="2"/>
    <rect x="24" y="26" width="80" height="80" rx="14" fill="#f7ece3"/>
    <rect x="122" y="38" width="240" height="18" rx="9" fill="#e6ddd4"/>
    <rect x="122" y="72" width="170" height="14" rx="7" fill="#efe7de"/>
  </g>
  <g transform="translate(700 244)">
    <rect x="0" y="0" width="412" height="132" rx="18" fill="#ffffff" stroke="#f0e4da" stroke-width="2"/>
    <rect x="24" y="26" width="80" height="80" rx="14" fill="#f7ece3"/>
    <rect x="122" y="38" width="210" height="18" rx="9" fill="#e6ddd4"/>
    <rect x="122" y="72" width="190" height="14" rx="7" fill="#efe7de"/>
  </g>
  <g transform="translate(700 392)">
    <rect x="0" y="0" width="412" height="132" rx="18" fill="#ffffff" stroke="#f0e4da" stroke-width="2"/>
    <rect x="24" y="26" width="80" height="80" rx="14" fill="#f7ece3"/>
    <rect x="122" y="38" width="225" height="18" rx="9" fill="#e6ddd4"/>
    <rect x="122" y="72" width="150" height="14" rx="7" fill="#efe7de"/>
  </g>

  <text x="88" y="420" font-family="DejaVu Sans, Arial, Helvetica, sans-serif" font-size="104" font-weight="bold" fill="#22160f">Ada<tspan fill="#e8501a">Acara</tspan></text>
  <text x="90" y="492" font-family="DejaVu Sans, Arial, Helvetica, sans-serif" font-size="38" fill="#5c4a3f">Jadwal acara Jakarta</text>
  <text x="90" y="548" font-family="DejaVu Sans, Arial, Helvetica, sans-serif" font-size="30" fill="#8a8378">Konser, pameran, festival, workshop</text>
</svg>`;

fs.mkdirSync('/root/adaacara/public/images', { recursive: true });
await sharp(Buffer.from(svg)).png({ compressionLevel: 9 }).toFile(OUT);
console.log('og-default.png dibuat');
