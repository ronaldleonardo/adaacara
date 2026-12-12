// Buang halaman acara yang sudah tidak ada di backend.
//
// Astro menulis ulang halaman yang masih ada, tapi tidak pernah menghapus file
// dari build sebelumnya. Hasilnya halaman "hantu": acara yang sudah dihapus atau
// diganti Atlas tetap bisa dibuka, lengkap dengan tanggal lama. Google sempat
// mengindeks /e/international-circus-...-dufan-2026/ yang menulis jam 10.00,
// padahal halaman resminya sekarang 12-19 dan jadwalnya beda.
//
// Aturan: dist/e hanya boleh berisi slug yang ada di /v1/sitemap Atlas plus
// public/data/extra-events.json. Sisanya dihapus; URL lama tetap hidup lewat
// redirect di serve.mjs (varian slug, lalu pencarian).
//
// Gagal ambil sitemap atau hasilnya mencurigakan = tidak menghapus apa pun.

import fs from 'node:fs';
import path from 'node:path';

const SITE = process.cwd();
const API = process.env.ADAACARA_API_BASE || 'http://192.168.18.4:8100';
const DIST = path.join(SITE, 'dist', 'e');

const slugDariPath = (p) => String(p || '').split('/').filter(Boolean).pop() || '';

async function main() {
  if (!fs.existsSync(DIST)) {
    console.log('[prune] dist/e belum ada, dilewati.');
    return;
  }

  const res = await fetch(`${API}/v1/sitemap`, { signal: AbortSignal.timeout(20000) });
  if (!res.ok) throw new Error(`sitemap ${res.status}`);
  const sitemap = await res.json();
  const valid = new Set((sitemap.events || []).map((e) => slugDariPath(e.path)));

  try {
    const extra = JSON.parse(fs.readFileSync(path.join(SITE, 'public/data/extra-events.json'), 'utf8'));
    for (const e of extra) if (e?.slug) valid.add(e.slug);
  } catch {
    // extra-events opsional
  }

  // Feed build ini juga jadi pegangan: Astro baru saja membangun halaman untuk setiap
  // acara di .feed-live.json, sementara /v1/sitemap Atlas kadang belum memuat acara
  // tanpa jam atau kualitas rendah. Dulu halaman itu dihapus setelah build padahal
  // kartu di beranda dan /jakarta/hari-ini/ masih menautnya: pengunjung yang klik
  // acara hari ini mendarat di hub kategori, bukan di acaranya. Sekarang halaman
  // yang dibangun dari feed aktif dipertahankan; halaman noindex tetap tidak masuk
  // sitemap karena sitemap_prune membaca meta robots.
  try {
    const feed = JSON.parse(fs.readFileSync(path.join(SITE, ".feed-live.json"), "utf8"));
    for (const e of feed) if (e && e.slug) valid.add(e.slug);
  } catch {
    // feed live belum ada (build pertama), abaikan
  }

  // Jaring pengaman: jangan pernah mengosongkan situs karena backend balas setengah.
  if (valid.size < 200) {
    console.log(`[prune] cuma ${valid.size} slug valid, terlalu sedikit. Tidak menghapus apa pun.`);
    return;
  }

  const dihapus = [];
  for (const file of fs.readdirSync(DIST)) {
    if (!file.endsWith('.html')) continue;
    const slug = file.slice(0, -5);
    if (valid.has(slug)) continue;
    fs.unlinkSync(path.join(DIST, file));
    dihapus.push(slug);
  }

  const log = { waktu: new Date().toISOString(), valid: valid.size, dihapus: dihapus.length };
  fs.writeFileSync(path.join(SITE, '.prune-log.json'), JSON.stringify(log));
  console.log(`[prune] ${dihapus.length} halaman basi dihapus, ${valid.size} slug valid dipertahankan.`);
}

main().catch((err) => {
  console.log(`[prune] dilewati: ${err.message}`);
});
