// serve.mjs — static server untuk adaacara.id (output Astro format: file).
// Tugas yang tidak bisa dilakukan Cloudflare Tunnel sendiri:
//   1. http  -> https  (301, kalau origin masih lihat scheme asli)
//   2. www   -> apex   (301, satu host saja yang diindeks)
//   3. /x.html -> /x/  (301, file build mentah jangan jadi URL publik)
//   4. catat 404 ke .404.log supaya kelihatan URL apa yang diambil Googlebot
// Canonical situs ini pakai trailing slash, jadi /blora/ TIDAK diubah ke /blora.
import http from 'node:http';
import { readFile, stat, appendFile } from 'node:fs/promises';
import { extname, join, normalize, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(process.env.DIST || join(HERE, 'dist'));
const PORT = Number(process.env.PORT || 8086);
const HOST = process.env.HOST || '0.0.0.0';
const APEX = (process.env.APEX || 'adaacara.id').toLowerCase();
const LOG404 = join(HERE, '.404.log');

// Slug acara yang benar-benar punya halaman, dibaca dari data build. Dipakai
// untuk mengantar URL acara lama (slug berubah, dapat akhiran -2, atau jam
// -1930) ke halaman acara yang sama, bukan ke halaman cari.
const SLUGS = (async () => {
  try {
    const isi = JSON.parse(await readFile(join(ROOT, "data/events.json"), "utf8"));
    return new Set(isi.map((e) => e && e.s).filter(Boolean));
  } catch {
    return new Set();
  }
})();

// Slug kota yang punya hub, dipakai untuk mengarahkan URL acara lama yang
// sudah tidak ada ke hub kotanya, bukan ke pencarian yang sering kosong.
const KOTA = (async () => {
  try {
    const isi = JSON.parse(await readFile(join(ROOT, "data/events.json"), "utf8"));
    const set = new Set();
    for (const e of isi) {
      const slug = String((e && e.c) || "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
      if (slug) set.add(slug);
    }
    return set;
  } catch {
    return new Set();
  }
})();

// Acara yang sama bisa muncul dengan slug berbeda pada tanggal yang sama: kota di
// slug dikoreksi (jakarta jadi bekasi), nama venue masuk slug (jiexpo), atau
// urutan kata berubah. Peta per tanggal ini dipakai untuk mencocokkan kata inti
// tanpa nama kota, angka, dan kata umum. Hanya dipakai kalau kandidatnya tunggal.
const KANDIDAT = (async () => {
  try {
    const isi = JSON.parse(await readFile(join(ROOT, "data/events.json"), "utf8"));
    const kataKota = new Set();
    for (const e of isi) {
      const k = String((e && e.c) || "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
      for (const t of k.split("-")) if (t) kataKota.add(t);
    }
    const abaikan = new Set(["the", "and", "at", "in", "of", "a", "an", "by", "with", "ft", "x", "s", "di", "untuk", "dan", "yang"]);
    const peta = new Map();
    for (const e of isi) {
      const s = String((e && e.s) || "");
      const m = s.match(/^(.*)-(\d{4})-(\d{2})-(\d{2})(?:-(\d{3,4}))?$/);
      if (!m) continue;
      const tgl = `${m[2]}-${m[3]}-${m[4]}`;
      if (!peta.has(tgl)) peta.set(tgl, []);
      const set = new Set();
      for (const t of m[1].split("-")) {
        if (!t || abaikan.has(t) || kataKota.has(t) || /^[0-9]+$/.test(t)) continue;
        set.add(t);
      }
      peta.get(tgl).push({ slug: s, set, jam: m[5] || null });
    }
    return peta;
  } catch {
    return new Map();
  }
})();

// Acara berulang (kelas harian, ibadah mingguan, klub malam) dapat tanggal baru
// tiap pekan, jadi URL lamanya ...-2026-12-13 masih diminta Google setelah sesinya
// lewat. Peta ini mengelompokkan slug live berdasarkan inti tanpa tanggal, urut
// tanggal terdekat, supaya URL lama bisa diantar ke sesi berikutnya yang masih ada,
// bukan berhenti di hub kota.
const INTI = (async () => {
  try {
    const isi = JSON.parse(await readFile(join(ROOT, "data/events.json"), "utf8"));
    const peta = new Map();
    for (const e of isi) {
      const s = String((e && e.s) || "");
      const m = s.match(/^(.*)-(\d{4}-\d{2}-\d{2})(?:-\d{3,4})?$/);
      if (!m) continue;
      if (!peta.has(m[1])) peta.set(m[1], []);
      const akhir = e.e ? new Date(e.e).toLocaleDateString("en-CA", { timeZone: "Asia/Jakarta" }) : "";
      peta.get(m[1]).push({ slug: s, tgl: m[2], akhir });
    }
    for (const arr of peta.values()) {
      arr.sort((a, b) => (a.tgl < b.tgl ? -1 : a.tgl > b.tgl ? 1 : 0));
    }
    return peta;
  } catch {
    return new Map();
  }
})();

// Atlas menyimpan 900+ URL acara yang slug-nya berubah (mis. dapat akhiran jam).
// Peta ini ditulis ulang tiap build ke dist/data/redirects.json, jadi pengunjung
// yang membuka URL lama langsung mendarat di halaman yang sama, bukan di
// pencarian. Dibaca sekali saat start; rebuild selalu restart service.
const REDIRECT = (async () => {
  try {
    const isi = JSON.parse(await readFile(join(ROOT, "data/redirects.json"), "utf8"));
    const peta = new Map();
    for (const r of isi.redirects || []) {
      if (!r || !r.from || !r.to) continue;
      peta.set(String(r.from), String(r.to));
    }
    return peta;
  } catch {
    return new Map();
  }
})();

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.ics': 'text/calendar; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.ico': 'image/x-icon',
  '.gif': 'image/gif',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.pdf': 'application/pdf',
};

function safePath(pathname) {
  let p;
  try { p = decodeURIComponent(pathname); } catch { return null; }
  if (p.includes('\0')) return null;
  const norm = normalize(p).replace(/^(\.\.[/\\])+/, '');
  if (norm.startsWith('..') || p.split('/').includes('..')) return null;
  return norm;
}

async function anyFile(base) {
  const tanpaSlash = base.replace(/\/+$/, '');
  for (const cand of [base, join(base, 'index.html'), `${tanpaSlash}.html`, `${base}.html`]) {
    try {
      const s = await stat(cand);
      if (s.isFile()) return cand;
    } catch {}
  }
  return null;
}

function catat404(path, ua) {
  const baris = `${new Date().toISOString()}\t${path}\t${(ua || '-').slice(0, 120)}\n`;
  appendFile(LOG404, baris).catch(() => {});
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  let path = url.pathname;

  const proto = req.headers['x-forwarded-proto'] || '';
  const rawHost = (req.headers.host || '').split(',')[0].trim();

  if (proto === 'http') {
    res.writeHead(301, { Location: `https://${rawHost}${path}${url.search}` });
    return res.end();
  }

  if (APEX && rawHost.toLowerCase() === `www.${APEX}`) {
    res.writeHead(301, { Location: `https://${APEX}${path}${url.search}` });
    return res.end();
  }

  // File build mentah tidak pernah jadi URL publik. /blora.html -> /blora/
  if (path.toLowerCase().endsWith('.html')) {
    let clean = path.slice(0, -5);
    if (clean.endsWith('/index')) clean = clean.slice(0, -6) || '/';
    if (clean !== '/' && !clean.endsWith('/')) clean += '/';
    res.writeHead(301, { Location: clean + url.search });
    return res.end();
  }

  // Kota dua kata masih diminta dengan spasi ter-encode (/tangerang%20selatan/komunitas/,
  // /bandar%20lampung/, 3 kali pada 20-21 Des). Slug kanon pakai tanda hubung, jadi
  // segmen pertama disamakan dulu; aturan hub di bawah yang mengantar sisanya.
  const segSpace = path.split('/');
  if (segSpace.length > 2 && /%20|%2520/i.test(segSpace[1])) {
    let slug = segSpace[1];
    try { slug = decodeURIComponent(slug); } catch {}
    slug = slug.trim().toLowerCase().replace(/\s+/g, '-');
    segSpace[1] = slug;
    res.writeHead(301, { Location: segSpace.join('/') + url.search });
    return res.end();
  }

  // URL lama berawalan /event/<slug> (4 kali pada 20-21 Des) sebenarnya /e/<slug>/.
  if (path.startsWith('/event/')) {
    const slug = path.slice('/event/'.length).replace(/\/+$/, '');
    if (slug && !slug.includes('/')) {
      const ada = await anyFile(join(ROOT, 'e', slug));
      if (ada) {
        res.writeHead(301, { Location: `/e/${slug}/` + url.search });
        return res.end();
      }
    }
  }

  // /kota/bali/ dan /kota/bali/desember-2026/ diminta orang, padahal hub kota
  // tinggal di /bali/. Antar ke hub kotanya, atau ke daftar kota kalau tidak ada.
  const kotaPrefiks = path.match(/^\/kota\/([a-z0-9-]+)\//i);
  if (kotaPrefiks) {
    const hubKota = await anyFile(join(ROOT, kotaPrefiks[1].toLowerCase()));
    res.writeHead(301, { Location: (hubKota ? `/${kotaPrefiks[1].toLowerCase()}/` : '/kota/') + url.search });
    return res.end();
  }

  // Kategori yang berubah nama. /jakarta/musik/ masih diminta orang dan Google.
  // Acara yang tadinya dobel: /e/djakarta-warehouse-project-... digabung ke DWP 2026.
  if (path === "/e/djakarta-warehouse-project-2026-12-11/") {
    res.writeHead(301, { Location: "/e/dwp-2026-jakarta-2026-12-11/" });
    return res.end();
  }

  // Acara 31 Des yang judul dan slug-nya berubah di sumber, tapi tiketnya masih
  // dijual. URL lama masih diminta Googlebot (30 dan 19 kali) dan dulu mendarat
  // di hub /bali/, padahal halaman acaranya ada dengan slug baru.
  const ACARA_PINDAH = {
    "/e/a-heavenly-new-year-s-celebration-bali-2026-12-31/": "/e/heavenly-nye-celebration-awakened-dreamers-rise-shine-bali-2026-12-31/",
    "/e/hatch-bali-uluwatu-new-year-s-eve-bali-2026-12-31/": "/e/hatch-new-year-s-eve-block-party-bali-2026-12-31/",
  };
  if (ACARA_PINDAH[path]) {
    res.writeHead(301, { Location: ACARA_PINDAH[path] });
    return res.end();
  }
  // /jakarta/belanja/ dulu di-alias ke hub karena halamannya belum dibangun. Sekarang
  // kategori Belanja punya 18 acara dan halamannya ada, jadi alias itu dibuang:
  // pengunjung yang klik chip Belanja malah mendarat di hub Jakarta, bukan daftar bazar.
  // /about diminta 25 kali oleh browser manusia (Firefox, Edge) dan selalu 404.
  // Halaman penjelasannya ada di /tentang/.
  const ALIAS = { "/jakarta/musik/": "/jakarta/konser/", "/jakarta/music/": "/jakarta/konser/", "/jakarta/semua/": "/jakarta/", "/about": "/tentang/", "/about/": "/tentang/", "/calendar.ics": "/kalender.ics" };
  if (ALIAS[path]) {
    res.writeHead(301, { Location: ALIAS[path] + url.search });
    return res.end();
  }

  // Kategori dulu punya URL sendiri di /kategori/<slug>/. Sekarang kategori
  // hanya hidup di bawah kota, jadi URL lama diarahkan ke kategori Jakarta
  // kalau halamannya ada, kalau tidak ke hub Jakarta. 301, bukan 404.
  if (path.startsWith('/kategori/')) {
    const slug = path.slice('/kategori/'.length).replace(/\/+$/, '');
    if (slug && !slug.includes('/')) {
      const ada = await anyFile(join(ROOT, 'jakarta', slug));
      res.writeHead(301, { Location: (ada ? `/jakarta/${slug}/` : '/jakarta/') + url.search });
      return res.end();
    }
  }

  // Kategori per kota cuma dibangun untuk kota yang punya cukup acara, jadi URL
  // seperti /surabaya/komunitas/ (diminta Amazonbot 12 Des) balas 404. Kalau hub
  // kotanya ada, antar ke sana daripada jadi jalan buntu.
  // Slug kategori per kota. Dulu cuma daftar kecil kategori kanon yang diantar ke
  // hub kota, sisanya 404 mentah. Kenyataannya orang datang dari Google ke
  // /bali/religi/, /bali/kesehatan/, /bali/kreatif/ (9 kali pada 13 Des) dan
  // semuanya jalan buntu karena halaman kategori hanya dibangun untuk Jakarta.
  // Sekarang semua /<kota>/<slug>/ yang bukan halaman nyata diantar ke hub kota.
  // Hub harus benar-benar ada, jadi /wp-admin/x/ tetap 404.
  const BUKAN_KOTA = new Set(["e", "cari", "semua", "data", "kirim", "kota", "api"]);
  const slugKota = path.match(/^\/([a-z0-9-]+)\/([a-z0-9-]+)\/?$/i);
  if (slugKota && !BUKAN_KOTA.has(slugKota[1].toLowerCase())) {
    const berkas = await anyFile(join(ROOT, path.replace(/^\//, "").replace(/\/+$/, "")));
    if (!berkas) {
      const hub = await anyFile(join(ROOT, slugKota[1].toLowerCase()));
      if (hub) {
        res.writeHead(301, { Location: `/${slugKota[1].toLowerCase()}/` + url.search });
        return res.end();
      }
    }
  }

  // /semua/21/ diminta Google dan pengunjung padahal halaman terakhir 20.
  // Nomor halaman yang lewat dari halaman terakhir diantar ke halaman terakhir,
  // bukan 404.
  const halSemua = path.match(/^\/semua\/(\d+)\/?$/i);
  if (halSemua) {
    const berkas = await anyFile(join(ROOT, 'semua', halSemua[1]));
    if (!berkas) {
      let akhir = 1;
      for (let n = 2; n < 200; n++) {
        if (await anyFile(join(ROOT, 'semua', String(n)))) akhir = n; else break;
      }
      res.writeHead(301, { Location: (akhir > 1 ? `/semua/${akhir}/` : '/semua/') + url.search });
      return res.end();
    }
  }

  // Hub bulan yang sudah lewat. Halamannya sengaja tidak dibangun lagi, tapi URL-nya
  // masih diminta. Arahkan ke hub kota daripada 404.
  const bulanLalu = path.match(/^\/([a-z0-9-]+)\/(\d{4})-(\d{2})\/$/i);
  if (bulanLalu) {
    const sekarang = new Date();
    const kunci = `${sekarang.getFullYear()}-${String(sekarang.getMonth() + 1).padStart(2, '0')}`;
    const kotaBulan = bulanLalu[1].toLowerCase();
    const hubBulan = await anyFile(join(ROOT, kotaBulan));
    if (`${bulanLalu[2]}-${bulanLalu[3]}` < kunci || !hubBulan) {
      // /bogor/2026-12/ diminta 9 kali pada 21 Des padahal Bogor tidak punya hub.
      // Kota Jabodetabek tanpa hub diantar ke hub Jabodetabek, kota lain ke /kota/.
      const JABODETABEK = new Set(["bogor", "depok", "bekasi", "tangerang", "tangerang-selatan"]);
      const tujuanBulan = hubBulan ? `/${kotaBulan}/` : (JABODETABEK.has(kotaBulan) ? "/jabodetabek/" : "/kota/");
      res.writeHead(301, { Location: tujuanBulan + url.search });
      return res.end();
    }
  }

  // URL bertanggal penuh (/jakarta/2026-12-12/) diminta Googlebot dan beberapa
  // bot lain, padahal situs ini tidak punya halaman per tanggal. Antar ke halaman
  // hari ini/minggu ini kalau tanggalnya dekat, kalau tidak ke hub bulan.
  const tanggalPenuh = path.match(/^\/([a-z0-9-]+)\/(\d{4})-(\d{2})-(\d{2})\/$/i);
  if (tanggalPenuh) {
    const kota = tanggalPenuh[1].toLowerCase();
    const target = `${tanggalPenuh[2]}-${tanggalPenuh[3]}-${tanggalPenuh[4]}`;
    const hariIni = new Date(Date.now() + 7 * 3600 * 1000).toISOString().slice(0, 10);
    const sepekan = new Date(Date.now() + 7 * 3600 * 1000 + 7 * 86400 * 1000).toISOString().slice(0, 10);
    if (kota === 'jakarta' && target === hariIni) {
      res.writeHead(301, { Location: '/jakarta/hari-ini/' });
      return res.end();
    }
    if (kota === 'jakarta' && target > hariIni && target <= sepekan) {
      res.writeHead(301, { Location: '/jakarta/minggu-ini/' });
      return res.end();
    }
    const bulan = target.slice(0, 7);
    if (await anyFile(join(ROOT, kota, bulan))) {
      res.writeHead(301, { Location: `/${kota}/${bulan}/` });
      return res.end();
    }
    res.writeHead(301, { Location: `/${kota}/` });
    return res.end();
  }

  // URL tanpa garis miring di akhir disamakan ke bentuk canonical (/blora -> /blora/).
  // Hanya untuk path tanpa ekstensi; file .xml/.json/.ics/.svg dibiarkan apa adanya.
  if (path.length > 1 && !path.endsWith('/') && !extname(path)) {
    const kandidat = await anyFile(join(ROOT, path.replace(/^\//, '')));
    if (kandidat) {
      res.writeHead(301, { Location: path + '/' + url.search });
      return res.end();
    }
  }

  let rel = safePath(path);
  if (rel === null) {
    res.writeHead(400, { 'Content-Type': 'text/plain' });
    return res.end('Bad Request');
  }
  if (rel === '' || rel === '/') rel = 'index.html';
  let file = await anyFile(join(ROOT, rel.replace(/^\//, '')));

  // URL acara lama: slug bisa berubah atau dapat akhiran nomor/jam. Kalau
  // variannya cuma satu dan halamannya ada, antar langsung ke acara itu.
  if (!file && path.startsWith("/e/")) {
    const peta = await REDIRECT;
    let dibuka = path;
    try {
      dibuka = decodeURIComponent(path);
    } catch {
      dibuka = path;
    }
    const tujuan = peta.get(dibuka) || peta.get(dibuka.endsWith("/") ? dibuka : dibuka + "/");
    if (tujuan) {
      const relTujuan = tujuan.replace(/^https?:\/\/[^/]+/i, "");
      res.writeHead(301, { Location: relTujuan + (relTujuan.includes("?") ? "&" : "?") + url.search.replace(/^\?/, "") });
      return res.end();
    }
  }

  if (!file && path.startsWith("/e/")) {
    const set = await SLUGS;
    let inti = path.slice(3);
    while (inti.endsWith("/")) inti = inti.slice(0, -1);
    // Akhiran varian bisa nomor urut ("-2") atau tanggal/jam ("-12-19", "-1930").
    // Dulu cuma angka murni, jadi slug lama ...-dufan-2026 tidak ketemu halaman
    // penggantinya ...-dufan-2026-12-19 dan jatuh ke pencarian.
    const angka = (t) => t.length > 0 && /^[0-9]+(-[0-9]+)*$/.test(t);
    const calon = new Set();
    const pisah = inti.lastIndexOf("-");
    if (pisah > 0 && angka(inti.slice(pisah + 1))) {
      const dasar = inti.slice(0, pisah);
      if (set.has(dasar)) calon.add(dasar);
    }
    for (const x of set) {
      if (x.startsWith(inti + "-") && angka(x.slice(inti.length + 1))) calon.add(x);
      if (inti.startsWith(x + "-") && angka(inti.slice(x.length + 1))) calon.add(x);
    }
    if (calon.size === 1) {
      res.writeHead(301, { Location: "/e/" + [...calon][0] + "/" });
      return res.end();
    }
  }

  // URL acara berulang yang tanggalnya sudah bergeser: antar ke sesi berikutnya
  // dari acara yang sama kalau masih ada di katalog. Orang yang datang dari Google
  // dengan judul acara yang benar mendarat di acara itu, bukan di daftar kota.
  if (!file && path.startsWith("/e/")) {
    const intiSlug = path.slice(3).replace(/\/+$/, "");
    const m = intiSlug.match(/^(.*)-\d{4}-\d{2}-\d{2}(?:-\d{3,4})?$/);
    if (m) {
      const peta = await INTI;
      const daftar = peta.get(m[1]) || [];
      const hariIni = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Jakarta" });
      const berikut = daftar.find((x) => (x.akhir || x.tgl) >= hariIni);
      if (berikut) {
        catat404(path, req.headers["user-agent"]);
        res.writeHead(301, { Location: `/e/${berikut.slug}/` });
        return res.end();
      }
    }
  }

  // Slug acara lama yang tanggalnya sama tapi ejaan kota/venue di slug berubah.
  // Contoh: ...-jakarta-2026-12-25 yang halamannya kini ...-jiexpo-2026-12-25.
  // Hanya dipakai kalau kata intinya mirip dan kandidatnya tunggal.
  if (!file && path.startsWith("/e/")) {
    const slug = path.slice(3).replace(/\/+$/, "");
    const m = slug.match(/^(.*)-(\d{4})-(\d{2})-(\d{2})(?:-(\d{3,4}))?$/);
    if (m) {
      const tgl = `${m[2]}-${m[3]}-${m[4]}`;
      const jam = m[5] || null;
      const peta = await KANDIDAT;
      const daftar = peta.get(tgl) || [];
      const abaikan = new Set(["the", "and", "at", "in", "of", "a", "an", "by", "with", "ft", "x", "s", "di", "untuk", "dan", "yang"]);
      const kataAcara = new Set();
      for (const t of m[1].split("-")) {
        if (!t || abaikan.has(t) || /^[0-9]+$/.test(t)) continue;
        kataAcara.add(t);
      }
      if (kataAcara.size >= 2 && daftar.length) {
        const calon = [];
        for (const c of daftar) {
          let iris = 0;
          for (const t of kataAcara) if (c.set.has(t)) iris++;
          if (iris < 2) continue;
          const skor = iris / (kataAcara.size + c.set.size - iris);
          if (skor >= 0.6) calon.push({ slug: c.slug, jam: c.jam, skor });
        }
        if (calon.length) {
          calon.sort((a, b) => b.skor - a.skor);
          let pilih = calon.filter((c) => c.skor === calon[0].skor);
          if (pilih.length > 1 && jam) {
            const samaJam = pilih.filter((c) => c.jam === jam);
            if (samaJam.length) pilih = samaJam;
          }
          if (pilih.length > 1) {
            const tanpaJam = pilih.filter((c) => !c.jam);
            if (tanpaJam.length) pilih = tanpaJam;
          }
          if (pilih.length === 1) {
            catat404(path, req.headers["user-agent"]);
            res.writeHead(301, { Location: `/e/${pilih[0].slug}/` });
            return res.end();
          }
        }
      }
    }
  }

  // Acara yang sudah tidak ada: daripada 404, antar ke pencarian dengan kata kunci
  // dari slug-nya. Orang tetap dapat sesuatu, dan URL lama tidak jadi jalan buntu.
  if (!file && path.startsWith('/e/')) {
    const slug = path.slice(3).replace(/\/+$/, '');
    const tanpaTanggal = slug.replace(/-\d{4}-\d{2}-\d{2}$/, '');
    const kotaSet = await KOTA;
    const bagian = tanpaTanggal.split('-');
    let kota = '';
    for (let n = 1; n <= 3 && n <= bagian.length; n++) {
      const calon = bagian.slice(-n).join('-');
      if (kotaSet.has(calon)) { kota = calon; break; }
    }
    const kata = tanpaTanggal.replace(/-/g, ' ').trim();
    if (kota) {
      catat404(path, req.headers['user-agent']);
      res.writeHead(302, { Location: `/${kota}/` });
      return res.end();
    }
    if (kata) {
      catat404(path, req.headers['user-agent']);
      res.writeHead(302, { Location: `/cari/?q=${encodeURIComponent(kata)}&lewat=1` });
      return res.end();
    }
  }

  // Halaman /cari/<kunci>/ hanya dibangun untuk kata kunci populer. Sisanya jangan
  // jadi 404: kirim ke pencarian biasa dengan kata kunci yang sama.
  if (!file && path.startsWith('/cari/') && path !== '/cari/') {
    const kunci = path.slice(6).replace(/\/+$/, '').replace(/-/g, ' ');
    if (kunci) {
      res.writeHead(302, { Location: `/cari/?q=${encodeURIComponent(kunci)}` });
      return res.end();
    }
  }

  // /jakarta/2026-12-13 (hub tanggal) tidak pernah dibangun, jadi tautan seperti
  // itu berakhir 404 mentah. Antar ke halaman minggu ini kalau tanggalnya masih
  // di pekan berjalan, selain itu ke hub bulan yang memang ada.
  if (!file) {
    const tgl = path.match(/^\/([a-z-]+)\/(\d{4})-(\d{2})-(\d{2})\/?$/);
    if (tgl) {
      const kota = tgl[1].replace(/[^a-z-]/g, '');
      const hariIni = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Jakarta' });
      const selisih = (Date.parse(tgl[2] + '-' + tgl[3] + '-' + tgl[4]) - Date.parse(hariIni)) / 86400000;
      const adaBulan = !!(await anyFile(join(ROOT, kota, tgl[2] + '-' + tgl[3])));
      if (selisih >= -1 && selisih <= 7) {
        res.writeHead(301, { Location: '/' + kota + '/minggu-ini/' });
        return res.end();
      }
      res.writeHead(301, { Location: adaBulan ? '/' + kota + '/' + tgl[2] + '-' + tgl[3] + '/' : '/' + kota + '/' });
      return res.end();
    }
  }

  // Kota yang acaranya belum cukup tidak punya hub sendiri. Pencarian untuk kota
  // tanpa acara selalu kosong (0 hasil), jadi jangan kirim pengunjung ke sana:
  // kota Jabodetabek ke hub /jabodetabek/, sisanya ke daftar /kota/.
  if (!file && /^\/[a-z]+\/?$/i.test(path)) {
    const kata = path.replace(/^\//, '').replace(/\/$/, '');
    const JABODETABEK = new Set(["bogor", "depok", "bekasi", "tangerang", "tangerang-selatan"]);
    catat404(path, req.headers['user-agent']);
    res.writeHead(302, { Location: JABODETABEK.has(kata) ? "/jabodetabek/" : "/kota/" });
    return res.end();
  }

  // Tautan lama gaya slug (/jakarta-fair-2026/) tidak punya halaman lagi. Daripada
  // 404 mentah, antar ke pencarian dengan kata kunci dari slug-nya. Hanya untuk
  // path tanpa ekstensi supaya file statis yang salah tetap kelihatan 404-nya.
  if (!file && !extname(path) && /^\/[a-z0-9-]+\/$/i.test(path) && path.includes('-')) {
    const kata = path.replace(/^\//, '').replace(/\/$/, '').replace(/-\d{4}$/, '').replace(/-/g, ' ');
    catat404(path, req.headers['user-agent']);
    res.writeHead(302, { Location: `/cari/?q=${encodeURIComponent(kata)}` });
    return res.end();
  }

  if (!file) {
    catat404(path, req.headers['user-agent']);
    file = await anyFile(join(ROOT, '404'));
    if (!file) {
      res.writeHead(404, { 'Content-Type': 'text/plain' });
      return res.end('Not Found');
    }
    res.writeHead(404, { 'Content-Type': MIME[extname(file)] || 'text/html; charset=utf-8' });
    return res.end(await readFile(file));
  }
  const body = await readFile(file);
  const ext = extname(file).toLowerCase();
  res.writeHead(200, {
    'Content-Type': MIME[ext] || 'application/octet-stream',
    'Cache-Control': ext === '.html' ? 'no-cache' : 'public, max-age=3600',
    'X-Robots-Tag': 'index, follow',
  });
  res.end(body);
});

server.listen(PORT, HOST, () => {
  console.log(`serve.mjs: ${ROOT} on http://${HOST}:${PORT} (apex=${APEX})`);
});
