// Data layer AdaAcara: ambil event real dari backend Atlas (/v1/events) saat build (SSG).
// Kontrak backend: { data: [...], next_cursor, has_more, generated_at }
// Field per event: id, slug, title, description, url, image,
//   start_datetime, end_datetime (ISO8601 +07:00), city,
//   venue {name,address,lat,lng}, category[], tags[], organizer,
//   price {min,max,currency}, source, updated_at
//
// Penting: kalau backend nggak bisa diakses, fetchEvents() balikin []
// supaya build tetap jalan (nggak crash). Nggak ada data hardcode lagi.

export interface Venue {
  name: string;
  address: string;
  lat: number | null;
  lng: number | null;
}

export interface Price {
  min: number | null;
  max: number | null;
  currency: string;
}

import fs from 'node:fs';

// Peta poster asli -> WebP lokal hasil scripts/adaacara_img.mjs.
// Dibaca sekali saat build; kalau file belum ada, jatuh ke URL asli.
let IMG_MAP: Record<string, string | { thumb?: string; large?: string }> = {};
try {
  // process.cwd() = root proyek saat build. import.meta.url berubah setelah
  // Vite bundle, jadi jangan dipakai buat baca file di folder public.
  IMG_MAP = JSON.parse(
    fs.readFileSync(process.cwd() + '/public/data/img-map.json', 'utf8'),
  );
} catch {
  IMG_MAP = {};
}

// Poster asli hasil backfill og:image (scripts/aa_backfill_img.mjs), per slug.
// Dipakai buat acara yang di feed cuma punya gambar fallback Atlas.
let SLUG_IMG: Record<string, { thumb?: string; large?: string }> = {};
try {
  SLUG_IMG = JSON.parse(
    fs.readFileSync(process.cwd() + '/public/data/img-slug.json', 'utf8'),
  );
} catch {
  SLUG_IMG = {};
}

// Poster yang sumbernya sudah divonis nggak layak oleh scripts/adaacara_img.mjs
// (hasil kompres < 1 KB = gambar sumber 1x1 piksel / kosong). URL-nya sengaja
// TIDAK masuk IMG_MAP, tapi tanpa daftar ini loader jatuh ke "pakai URL asli",
// jadi halaman detail merender kotak putih. Anggap tanpa poster.
let IMG_BURUK: Set<string> = new Set();
try {
  const state = JSON.parse(
    fs.readFileSync(process.cwd() + '/public/data/img-state.json', 'utf8'),
  );
  // 2 = batas percobaan di script gambar: permanen (1x1) atau 404 berulang.
  IMG_BURUK = new Set(
    Object.entries(state?.gagal || {})
      .filter(([, n]) => Number(n) >= 2)
      .map(([url]) => url),
  );
} catch {
  IMG_BURUK = new Set();
}

export interface EventItem {
  id: string;
  slug: string;
  title: string;
  description: string;
  url: string;
  image: string; // versi kartu (640px)
  imageLarge: string; // versi halaman detail (1200px)
  start_datetime: string;
  end_datetime: string;
  city: string;
  venue: Venue;
  category: string[];
  tags: string[];
  organizer: string;
  price: Price;
  source: string;
  updated_at: string;
  // Field additive dari Atlas (semua nullable). Frontend wajib tahan null:
  // selama backend belum ngisi, nilainya kosong dan perilaku lama nggak berubah.
  area: string; // "Jakarta Barat" (city tetap Jakarta)
  status: string; // scheduled | postponed | cancelled | sold_out | past
  is_free: boolean | null;
  /** tautan situs resmi kalau acara ini juga terdaftar di sumber lain (lihat duplikat.json) */
  url_resmi?: string;
  /** rentang tanggalnya nyata (festival/sirkus berminggu), bukan masa berlaku tiket */
  rentang_nyata?: boolean;
  price_note: string;
  series_key?: string; // dari Atlas: satu pementasan = satu series, dipakai buat ngelompokin jadwal
  quality_score: number | null; // <60 = noindex, <40 = nggak dikirim backend
  first_seen_at: string;
  last_seen_at: string;
  dedupe_key: string;
  // Diisi di frontend, bukan dari backend: jumlah jadwal untuk pementasan yang sama
  // (Show 1..4 dari sumber yang sama).
  show_count?: number;
}

export interface CategoryMeta {
  slug: string;
  label: string;
  emoji: string;
  count: number;
}

const env = (typeof process !== 'undefined' ? process.env : {}) as Record<string, string | undefined>;
const API_BASE = (env.ADAACARA_API_BASE || 'http://192.168.18.4:8100').replace(/\/+$/, '');
export const API_URL = `${API_BASE}/v1/events`;

// Backend sesekali nulis em dash. Di situs ini em dash dilarang, jadi dibersihin di render.
// Sama seperti cleanText, tapi baris baru DIPERTAHANKAN.
// Deskripsi sumber biasanya sudah terstruktur (judul, tanggal, alamat, butir);
// kalau semua baris diratakan jadi satu, informasinya hilang dan teksnya jadi
// satu paragraf panjang yang nggak kebaca.
function cleanBlock(value: unknown): string {
  if (typeof value !== 'string') return '';
  return value
    .replace(/\r/g, '')
    .replace(/[\u00a0]/g, ' ')
    // Em dash / en dash dilarang di situs ini, termasuk yang datang dari deskripsi
    // mentah backend. Diganti strip spasi, sama seperti cleanText.
    .replace(/\s*[\u2014\u2013]\s*/g, ' - ')
    // Sisa markup ikut ter-scrape dari halaman sumber: 219 dari 958 acara Megatix
    // membawa awalan literal "v-pre>" di deskripsinya, jadi kalimat pertama yang
    // dibaca pengunjung (dan yang dikirim ke meta description + JSON-LD) berisi
    // potongan tag itu. Buang di sumber supaya semua tampilan ikut bersih.
    .replace(/(^|\n)\s*v-pre>\s*/gi, '$1')
    .split('\n')
    .map((b) => b.replace(/[ \t]+/g, ' ').trim())
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

// Backend sesekali mengirim teks yang sudah di-HTML-escape (`Samadi Wellness &amp; ...`
// di field organizer). Kalau dibiarkan, Astro meng-escape sekali lagi saat render,
// jadi pengunjung melihat tulisan "&amp;" dan JSON-LD membawa nama yang salah.
// Decode SEKALI di sini. Sengaja tanpa `&lt;` / `&gt;`: teks yang memang berisi
// tanda kurung sudut tidak perlu jadi `<` mentah di dalam blok JSON-LD.
const ENTITAS: Record<string, string> = {
  amp: '&',
  '#38': '&',
  quot: '"',
  apos: "'",
  '#39': "'",
  nbsp: ' ',
};

function decodeEntitas(value: string): string {
  return value.replace(/&(amp|quot|apos|nbsp|#38|#39);/g, (m, k) => ENTITAS[k] ?? m);
}

function cleanText(value: unknown): string {
  if (typeof value !== 'string') return '';
  return decodeEntitas(value)
    .replace(/\s*[\u2014\u2013]\s*/g, ' - ')
    .replace(/\s+/g, ' ')
    .trim();
}

// Nama venue dari sumber kadang bukan nama tempat, tapi pesan panjang untuk
// pengunjung ("Lokasi di suatu cafe di Tomang, namun ... konfirmasi ke +62...").
// Di kartu dan halaman detail kalimat itu terbaca seperti iklan spam dan mendorong
// jam serta harga keluar layar, jadi bagian instruksi dipotong untuk tampilan.
export function rapikanVenue(nama: string): string {
  const bersih = cleanText(nama || '').replace(/\s+/g, ' ').trim();
  if (!bersih) return '';
  const pola = /(\+?\d[\d\s\-().*]{6,}|\b(?:harap|hubungi|whatsapp|konfirmasi|cp|contact|rsvp)\b)/i;
  if (bersih.length <= 60 && !pola.test(bersih)) return bersih;
  let potong = bersih;
  const kena = potong.search(pola);
  if (kena > 0) potong = potong.slice(0, kena);
  potong = potong.replace(/[,\s]*(?:namun|tapi|tetapi)\b.*$/i, '');
  potong = potong.replace(/[\s,;:\-|/]+$/, '').trim();
  if (!potong) potong = bersih.slice(0, 48).replace(/\s+\S*$/, '').trim() + '...';
  return potong || bersih;
}

function toIso(value: unknown): string {
  const s = typeof value === 'string' ? value.trim() : '';
  if (!s) return '';
  const d = new Date(s);
  return isNaN(d.getTime()) ? '' : s;
}

// Judul dari sumber masih mentah: "SHREK JR. [Show 2 - Fri, 20 Nov 2026, 5 PM]".
// Tanggal dan jam sudah kita tampilkan sendiri dalam format Indonesia, jadi
// bagian itu dibuang. Kalau dibiarkan, judulnya dobel info, campur bahasa, dan
// jadi H1 + title tag yang jelek di hasil pencarian.
export function cleanTitle(judul: string): string {
  let t = judul;
  t = t.replace(/[\[(]([^\])]*)[\])]/g, (m, isi) =>
    /(\d|\bshow\b|\bday\b|\bpm\b|\bam\b|\bwib\b)/i.test(isi) ? ' ' : m,
  );
  t = t.replace(/\s*[-–—|]\s*show\s*\d+.*$/i, '');
  t = t.replace(/\s*[-–—|]\s*(hari|day)\s*\d+.*$/i, '');
  t = t.replace(/\s+/g, ' ').trim();
  t = t.replace(/[\s,;:.\-–—|]+$/, '');
  return t.length >= 3 ? t : judul.trim();
}

// Sebagian sumber (terutama workshop berulang di Bali) mengirim end_datetime
// placeholder 2036-12-30. Rentang 12 tahun itu bukan jadwal: kartu jadi menulis
// "3 Juli 2024 - 30 Desember 2036" dan acara 2024 terus dihitung "mendatang",
// padahal sudah lewat. Rentang di atas setahun dianggap tanggal selesai tidak sah,
// acara diperlakukan sebagai satu hari. Batas setahun masih longgar untuk acara
// multi-hari sungguhan (pameran, festival bulanan).
function akhirWajar(startIso: string, endIso: string): string {
  if (!endIso) return startIso;
  const a = new Date(startIso).getTime();
  const b = new Date(endIso).getTime();
  if (isNaN(a) || isNaN(b) || b <= a) return startIso;
  if (b - a > 366 * 86400000) return startIso;
  return endIso;
}

function normalise(raw: any): EventItem | null {
  // Atlas pernah ngirim slug dengan spasi ("sekadar-bandar lampung-..."), itu jadi
  // URL %20 yang nggak valid dan nggak bisa di-canonical-kan. Paksa format URL.
  const slug = cleanText(raw?.slug)
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '');
  const start = toIso(raw?.start_datetime);
  if (!slug || !start) return null;
  // Atlas: jangan render event yang title/venue-nya kosong
  if (!raw?.title || !raw?.venue?.name) return null;

  return {
    id: cleanText(raw?.id) || slug,
    slug,
    title: cleanTitle(cleanText(raw?.title) || slug),
    description: cleanBlock(raw?.description),
    url: typeof raw?.url === 'string' ? raw.url.trim() : '',
    image: (() => {
      const khusus = SLUG_IMG[slug];
      if (khusus?.thumb) return khusus.thumb;
      const asli = typeof raw?.image === 'string' ? raw.image.trim() : '';
      // Poster yang sumbernya cuma 1x1 piksel (sudah ditolak script gambar)
      // jangan dirender: kartu/halaman jadi kotak putih. Dianggap tanpa poster,
      // nanti dapat sampul tipografi dari gen-covers.
      if (IMG_BURUK.has(asli)) return '';
      // Versi lokal 640px jauh lebih ringan (25 KB vs 240 KB).
      const peta = IMG_MAP[asli];
      if (peta) return (typeof peta === 'string' ? peta : peta.thumb) || '';
      // Path relatif dari backend (mis. /images/fallbacks/redesign/...) menunjuk
      // aset milik Atlas, bukan aset situs ini, jadi kalau dirender jadi 404.
      // Anggap tanpa gambar: sampul tipografi otomatis yang dipakai.
      return /^https?:\/\//i.test(asli) ? asli : '';
    })(),
    // Versi 1200px khusus halaman detail. Kalau peta belum punya, pakai yang ada.
    imageLarge: (() => {
      const khusus = SLUG_IMG[slug];
      if (khusus?.large || khusus?.thumb) return khusus.large || khusus.thumb;
      const asli = typeof raw?.image === 'string' ? raw.image.trim() : '';
      if (IMG_BURUK.has(asli)) return '';
      const peta = IMG_MAP[asli];
      if (typeof peta === 'string') return peta;
      if (peta) return peta.large || peta.thumb;
      return /^https?:\/\//i.test(asli) ? asli : '';
    })(),
    start_datetime: start,
    end_datetime: akhirWajar(start, toIso(raw?.end_datetime)),
    // Kota kosong JANGAN diisi "Jakarta". Dulu acara Sidoarjo (KULTUR KREASI)
    // muncul sebagai kartu pertama /jakarta/hari-ini/ padahal venue-nya di East Java.
    // Kota kosong berarti Atlas belum tahu lokasinya, bukan berarti Jakarta.
    city: cleanText(raw?.city),
    venue: (() => {
      // Atlas kadang mengirim koordinat mentah ("-6.245481,106.797757") di kolom
      // nama dan alamat venue. Pengunjung tidak bisa datang ke angka; tampilkan
      // "Lokasi belum diumumkan" supaya kartu, share WhatsApp, dan JSON-LD jujur.
      const polaKoordinat = /^-?[0-9]+([.][0-9]+)?[ ]*,[ ]*-?[0-9]+([.][0-9]+)?$/;
      const namaMentah = cleanText(raw?.venue?.name);
      const alamatMentah = cleanText(raw?.venue?.address);
      const koordinat = polaKoordinat.test(namaMentah) || polaKoordinat.test(alamatMentah);
      return {
        name: koordinat || !namaMentah ? 'Lokasi belum diumumkan' : namaMentah,
        address: polaKoordinat.test(alamatMentah) ? '' : alamatMentah,
        lat: typeof raw?.venue?.lat === 'number' ? raw.venue.lat : null,
        lng: typeof raw?.venue?.lng === 'number' ? raw.venue.lng : null,
      };
    })(),
    // Koreksi taksonomi: sumber sering menaruh pertunjukan panggung di
    // "konser". Musikal/drama yang jelas panggung dipindah ke "teater".
    category: (() => {
      const dasar = Array.isArray(raw?.category) ? raw.category.map(cleanText).filter(Boolean) : [];
      const judul = cleanText(raw?.title);
      const panggung = /\b(musical|teater|theatre|drama|opera|wayang|sendratari)\b/i.test(judul);
      if (panggung && dasar.includes('konser') && !dasar.includes('teater')) {
        return dasar.map((c: string) => (c === 'konser' ? 'teater' : c));
      }
      return dasar;
    })(),
    tags: Array.isArray(raw?.tags) ? raw.tags.map(cleanText).filter(Boolean) : [],
    organizer: cleanText(raw?.organizer),
    price: {
      min: typeof raw?.price?.min === 'number' ? raw.price.min : null,
      max: typeof raw?.price?.max === 'number' ? raw.price.max : null,
      currency: cleanText(raw?.price?.currency) || 'IDR',
    },
    source: cleanText(raw?.source),
    updated_at: cleanText(raw?.updated_at),
    area: cleanText(raw?.area),
    status: cleanText(raw?.status),
    is_free: typeof raw?.is_free === 'boolean' ? raw.is_free : null,
    price_note: cleanText(raw?.price_note),
    quality_score: typeof raw?.quality_score === 'number' ? raw.quality_score : null,
    series_key: cleanText(raw?.series_key),
    first_seen_at: toIso(raw?.first_seen_at),
    last_seen_at: toIso(raw?.last_seen_at),
    dedupe_key: cleanText(raw?.dedupe_key),
  };
}

let pending: Promise<EventItem[]> | null = null;

// Slug dari sumber nggak dijamin unik: satu pementasan dipecah jadi "Show 3" dan
// "Show 4" dengan slug identik, dan dua workshop berbeda (peserta beda) juga bisa
// dapat slug sama. Astro cuma bikin satu halaman per path, jadi selama ini satu
// acara hilang tanpa jejak dari situs.
// Aturan:
//  - seri sama (series_key sama) = satu pementasan, satu halaman. Slug dibiarkan
//    kembar, yang dedupe adalah getStaticPaths, dan jadwal lain tampil di halaman itu.
//  - acara beda = dua halaman. Yang menempati slug asli adalah yang terakhir dari
//    API (persis perilaku live sekarang, jadi URL terindeks nggak ganti isi),
//    sisanya dapat akhiran -2, -3.
function unikSlug(events: EventItem[]): EventItem[] {
  const terakhir = new Map<string, EventItem>();
  for (const e of events) terakhir.set(e.slug, e);
  const dipakai = new Set(events.map((e) => e.slug));
  const hitung = new Map<string, number>();
  return events.map((e) => {
    const juara = terakhir.get(e.slug);
    if (juara === e || (juara && showKey(juara) === showKey(e))) return e;
    let n = (hitung.get(e.slug) || 1) + 1;
    let calon = `${e.slug}-${n}`;
    while (dipakai.has(calon)) calon = `${e.slug}-${++n}`;
    hitung.set(e.slug, n);
    dipakai.add(calon);
    console.log(`[events] slug kembar, acara beda: ${e.title} -> /e/${calon}/`);
    return { ...e, slug: calon };
  });
}

// Satu halaman promo kadang dipakai sumber untuk beberapa paket/tanggal, jadi
// deskripsinya kembar persis: BOOTCAMP 109 (Alumni/Personal/Family Package),
// RENCANG 2026 (dua sesi), WLT Day Bandung (offline vs live streaming).
// Teks kembar itu bikin meta description kembar (Google pilih satu, sisanya
// dianggap duplikat) dan pembaca nggak tahu halaman mana yang sedang dibuka.
// Aturan: HANYA halaman yang deskripsinya dipakai lebih dari satu halaman yang
// disentuh. Kalimat pembukanya disusun dari fakta acara itu sendiri (judul,
// tanggal, jam, venue, kota), jadi tidak ada karangan dan tidak ada acara lain
// yang berubah. Kalau fakta itu masih belum membedakan (mis. seri yang sama,
// tanggal sama), halaman dibiarkan apa adanya dan dicatat di log build.
function kalimatPembuka(e: EventItem): string {
  const zona = zonaKota(e.city);
  const mulai = e.start_datetime;
  const rentang = rentangAcara(e.start_datetime, e.end_datetime, !!e.rentang_nyata);
  const jam = tanpaJam(e) ? '' : formatTime(mulai, zona.tz);
  const hari =
    rentang.jendela || mulai.slice(0, 10) === rentang.selesai.slice(0, 10) || !rentang.selesai
      ? `${formatFullDate(mulai, zona.tz)}${jam ? `, pukul ${jam} ${zona.label}` : ''}`
      : dateRangeLabel(mulai, rentang.selesai, zona.tz);
  const tempat = [e.venue?.name, e.city].filter(Boolean).join(', ');
  const judul = (e.title || '').replace(/[\s.]+$/, '');
  return `${judul} berlangsung ${hari}${tempat ? ` di ${tempat}` : ''}.`;
}

function beriPembeda(events: EventItem[]): EventItem[] {
  const kunci = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  // Jendela pembanding HARUS sependek yang benar-benar tampil di hasil pencarian.
  // Dulu 200 karakter, sementara meta description dipotong ~155: dua deskripsi yang
  // baru berbeda di karakter 156-200 keluar sebagai meta identik tapi tidak pernah
  // dikelompokkan, jadi tidak pernah dapat kalimat pembeda (kasus Secret Comedy Night
  // 26 vs 29 Nov, Heart of Tea 18 Jan / 1 Mar / 12 Apr 2027).
  const JENDELA = 140;
  const grup = new Map<string, EventItem[]>();
  for (const e of events) {
    const d = (e.description || '').trim();
    if (d.length < 40) continue;
    const k = kunci(d).slice(0, JENDELA);
    const arr = grup.get(k);
    if (arr) arr.push(e);
    else grup.set(k, [e]);
  }

  const pembeda = new Map<string, string>();
  for (const arr of grup.values()) {
    const halaman = new Set(arr.map((e) => e.slug));
    if (halaman.size < 2) continue;
    const perHalaman = new Map<string, string>();
    for (const e of arr) perHalaman.set(e.id, kalimatPembuka(e));
    if (new Set(perHalaman.values()).size !== halaman.size) {
      console.log(`[events] deskripsi kembar, pembeda belum cukup: ${[...halaman].join(', ')}`);
      continue;
    }
    for (const [id, s] of perHalaman) pembeda.set(id, s);
  }

  if (!pembeda.size) return events;
  console.log(`[events] ${pembeda.size} acara diberi kalimat pembeda (deskripsi sumber kembar)`);
  return events.map((e) => {
    const s = pembeda.get(e.id);
    return s ? { ...e, description: `${s}\n${e.description}` } : e;
  });
}

// Kunci satu acara yang dilihat pengunjung: judul (tanpa tanda baca) + hari.
// Dua baris sumber dengan judul sama di hari yang sama = satu acara. Kunci ini
// dipakai DUA tempat dan wajib sama, kalau tidak daftar kartu dan daftar halaman
// yang dibangun bercerai (lihat satuPerAcara).
function kunciAcara(e: EventItem): string {
  return `${(e.title || '').toLowerCase().replace(/[^a-z0-9]/g, '')}|${e.start_datetime.slice(0, 10)}`;
}

// Satu path per slug. Kalau dua event satu seri berbagi slug, halaman yang dipakai
// adalah yang terakhir dari API, sama seperti kondisi live sebelum perbaikan ini.
// P69: acara uji coba dari sumber (judul "TESTING", "CONTOH", "Dummy", "Demo Ekskul")
// sempat tampil di beranda dan dapat halaman sendiri. Buat pengunjung itu kelihatan
// seperti situs belum jadi, jadi disaring sebelum satu halaman pun dibangun.
const POLA_UJI = /\b(testing|dummy|contoh|coba)\b|demo ekskul|\brender test\b|\btest render\b|\bqa test\b/i;
export function acaraUjiCoba(e: EventItem): boolean {
  return POLA_UJI.test(e.title || '');
}

export function pageEvents(events: EventItem[]): EventItem[] {
  // Satu halaman per acara mendatang, SATU PATH PER ACARA, semua kota.
  // Daftar ini yang menentukan alamat mana yang benar-benar dibangun, jadi semua
  // tautan ke /e/... harus diambil dari sini. Commit 6c00098 sempat membatasi ke
  // Jakarta saja tanpa menyaring tautannya: hub kota, /jabodetabek/, beranda, dan
  // blok "acara lain" terus menautkan halaman yang nggak pernah dibangun (866 link
  // 404). Acara kota lain tetap dipakai (POSISI = PILIHAN), gerbangnya quality_score.
  const map = new Map<string, EventItem>();
  const kunciJudul = new Set<string>();
  for (const e of events) {
    if (isPast(e)) continue;
    if (acaraUjiCoba(e)) continue;
    const kj = kunciAcara(e);
    if (map.has(e.slug) || kunciJudul.has(kj)) continue;
    kunciJudul.add(kj);
    map.set(e.slug, e);
  }
  return [...map.values()];
}

// P58: halaman acara yang jendelanya baru lewat dulu langsung hilang dari build,
// jadi URL yang sudah live dan terindeks balas 404 tanpa sempat bilang noindex dulu.
// Sekarang halaman itu dipertahankan HARI_LEWAT hari: tetap 200 (tautan lama tidak mati),
// tapi noindex + di luar sitemap (lihat e/[slug].astro dan sitemap_prune.py).
export const HARI_LEWAT = 7;

export function baruLewat(event: EventItem, now: Date = new Date()): boolean {
  const end = new Date(event.end_datetime || event.start_datetime);
  if (isNaN(end.getTime())) return false;
  const ms = now.getTime() - end.getTime();
  return ms >= 0 && ms <= HARI_LEWAT * 86400000;
}

// Halaman "sudah lewat" dibuat pakai kunci dan urutan yang sama dengan pageEvents(),
// supaya tidak ada slug/hari yang punya dua halaman atau tautan ke path yang tidak ada.
// Acara dibatalkan dan acara berkualitas rendah tidak dibangun: dua-duanya sudah noindex
// sejak awal, jadi tidak ada indeks lama yang perlu diselamatkan.
export function pageEventsLewat(events: EventItem[]): EventItem[] {
  const aktif = pageEvents(events);
  const slugTerpakai = new Set(aktif.map((e) => e.slug));
  const kunciTerpakai = new Set(aktif.map((e) => kunciAcara(e)));
  const hasil: EventItem[] = [];
  for (const e of events) {
    if (!baruLewat(e)) continue;
    if (e.status === 'cancelled') continue;
    const qs = typeof e.quality_score === 'number' ? e.quality_score : null;
    if (qs !== null && qs < 60) continue;
    const kj = kunciAcara(e);
    if (slugTerpakai.has(e.slug) || kunciTerpakai.has(kj)) continue;
    slugTerpakai.add(e.slug);
    kunciTerpakai.add(kj);
    hasil.push(e);
  }
  return hasil;
}

// P59: event yang berhenti dikirim Atlas (bukan sekadar jendelanya lewat) juga
// kehilangan halamannya, jadi URL yang sudah live balas 404 tanpa noindex lebih dulu.
// `adaacara_feed_archive.py` mencatat isi feed tiap build beserta bukti URL mana yang
// benar-benar punya halaman live (dist/e/<slug>.html). Di sini catatan itu dipakai
// ulang sebagai halaman arsip noindex. Alamat yang belum pernah live tidak pernah
// dihidupkan kembali oleh arsip.
export const HARI_HILANG = 14;

function bacaArsipFeed(): any[] {
  try {
    const d = JSON.parse(fs.readFileSync(process.cwd() + '/.feed-archive.json', 'utf8'));
    return Object.values(d?.entries || {}) as any[];
  } catch {
    return [];
  }
}

// Slug yang sudah dipakai halaman lain (aktif maupun arsip "baru lewat") tidak
// boleh dibuat dua kali: Astro gagal build kalau dua path punya params sama.
export function arsipHilang(events: EventItem[], sudahDibangun: Set<string> = new Set()): EventItem[] {
  const terpakai = new Set<string>([...events.map((e) => e.slug), ...sudahDibangun]);
  const kunciTerpakai = new Set(events.map((e) => kunciAcara(e)));
  const hasil: EventItem[] = [];
  for (const ent of bacaArsipFeed()) {
    const page = typeof ent?.page === 'string' ? ent.page : '';
    if (!page || terpakai.has(page)) continue;
    const e = ent?.event as EventItem | undefined;
    if (!e || typeof e !== 'object' || !e.slug || !e.title) continue;
    // Catatan harus menunjuk URL yang sama dan slug-nya aman untuk URL; kalau tidak,
    // kita tidak punya bukti alamat itu pernah ada, jadi jangan bikin alamat baru.
    if (e.slug !== page || /[^a-z0-9-]/.test(page)) continue;
    if (e.status === 'cancelled') continue;
    const qs = typeof e.quality_score === 'number' ? e.quality_score : null;
    if (qs !== null && qs < 60) continue;
    const kj = kunciAcara(e);
    if (kunciTerpakai.has(kj)) continue;
    const umur = (Date.now() - new Date(ent.last || 0).getTime()) / 86400000;
    if (!(umur <= HARI_HILANG)) continue;
    terpakai.add(e.slug);
    kunciTerpakai.add(kj);
    hasil.push(e);
  }
  return hasil;
}

// Satu acara bisa masuk dua kali dari dua sumber dengan judul yang beda sedikit
// (titik dua hilang) dan series_key yang beda, jadi collapseShows menganggapnya
// dua pementasan. Akibatnya daftar kartu menampilkan acara itu dua kali, dan salah
// satunya menaut ke slug yang nggak dibangun karena pageEvents() membuang baris
// kembar (P33: beranda + 3 hub menaut /e/mfl-x-cnc-.../ yang 404).
// Perbaikan di akarnya: buang baris kembar SEKALI di loader, pakai kunci yang
// sama dengan pageEvents() dan urutan yang sama (yang pertama menang, jadi slug
// dan halaman yang sudah live nggak pindah alamat). Semua pemakai fetchEvents()
// (daftar kartu, sitemap, kalender, JSON-LD) lalu melihat himpunan yang sama.
export function satuPerAcara(events: EventItem[]): EventItem[] {
  const kunciJudul = new Set<string>();
  const hasil: EventItem[] = [];
  for (const e of events) {
    const kj = kunciAcara(e);
    if (kunciJudul.has(kj)) {
      console.log(`[events] judul+tanggal kembar dibuang: ${e.title} (/e/${e.slug}/)`);
      continue;
    }
    kunciJudul.add(kj);
    hasil.push(e);
  }
  return hasil;
}

async function ambilHalaman(cursor?: string): Promise<any> {
  const url = cursor ? `${API_URL}?cursor=${encodeURIComponent(cursor)}` : API_URL;
  const res = await fetch(url, {
    headers: { accept: 'application/json' },
    signal: AbortSignal.timeout(20000),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

// Ambil SEMUA halaman. Sekarang backend balikin 25 event dalam satu halaman (has_more=false),
// tapi begitu Atlas punya ratusan event dia bakal pakai cursor. Loop disiapin dari sekarang:
// kalau halaman berikutnya nggak nambah event baru (mis. nama parameter cursor beda), stop.
async function ambilJson(url: string): Promise<any> {
  const res = await fetch(url, {
    headers: { accept: 'application/json' },
    signal: AbortSignal.timeout(20000),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status} ${url}`);
  return res.json();
}

function denganParam(params: Record<string, string | number>): string {
  const q = new URLSearchParams(
    Object.entries(params).map(([k, v]) => [k, String(v)])
  ).toString();
  return q ? `${API_URL}?${q}` : API_URL;
}

// Backend membatasi 50 event per respons DAN cursor-nya nggak jalan (halaman 2 isinya sama).
// Jadi 139 acara cuma kebaca 50. Akal-akalan: pecah query per kota, dan kota yang >50
// dipecah lagi per kategori (lalu per bulan kalau masih mentok). Dedupe pakai id.
async function load(): Promise<EventItem[]> {
  try {
    const semua = new Map<string, any>();
    const tambah = (arr: any[]) => {
      for (const e of arr) if (e && typeof e.id === 'string' && !semua.has(e.id)) semua.set(e.id, e);
    };

    // Cursor Atlas jalan penuh sejak 22 Nov (katalog Megatix Bali masuk): 1013 event
    // dalam 6 halaman. ?limit=200 cuma halaman pertama, dan sharding per kota nggak
    // bisa menyelamatkan kota raksasa (Bali 841, per kategori masih >50 event), jadi
    // situs cuma tahu 4 dari 105 acara Jakarta yang mendatang. Sekarang ikuti
    // next_cursor sampai habis, dengan pengaman kalau cursor mandek (halaman sama).
    const pertama = await ambilJson(denganParam({ limit: '200' }));
    const halamanPertama = (pertama?.data || []).length;
    tambah(pertama?.data || []);

    let cursor = pertama?.next_cursor;
    for (let i = 0; pertama?.has_more && cursor && i < 20; i += 1) {
      const lanjut = await ambilJson(denganParam({ limit: '200', cursor }));
      const sebelum = semua.size;
      tambah(lanjut?.data || []);
      if (semua.size === sebelum) break; // cursor balik halaman yang sama: stop
      cursor = lanjut?.next_cursor;
      if (!lanjut?.has_more) break;
    }

    // Jaring pengaman lama: kalau cursor ternyata nggak nambah apa pun (regresi
    // backend), pecah per kota/kategori/bulan seperti sebelumnya.
    if (pertama?.has_more && semua.size <= halamanPertama) {
      const facets = await ambilJson(`${API_BASE}/v1/facets`);
      const kota: Record<string, number> = facets?.cities || {};
      const kategori = Object.keys(facets?.categories || {});
      const bulan = Object.keys(facets?.months || {});

      for (const [namaKota, jumlah] of Object.entries(kota)) {
        if (Number(jumlah) < 5) continue; // di bawah gate kota, nggak kita render
        if (Number(jumlah) <= 50) {
          tambah((await ambilJson(denganParam({ city: namaKota })))?.data || []);
          continue;
        }
        for (const kat of kategori) {
          const body = await ambilJson(denganParam({ city: namaKota, category: kat }));
          if (body?.has_more) {
            for (const bln of bulan) {
              tambah((await ambilJson(denganParam({ city: namaKota, category: kat, month: bln })))?.data || []);
            }
          } else {
            tambah(body?.data || []);
          }
        }
      }
    }

    const mentah = [...semua.values()];
    const dariApi = mentah.map(normalise).filter((e: EventItem | null): e is EventItem => e !== null);

    // Acara dari sumber resmi (public/data/extra-events.json). Promotor besar
    // mengumumkan konser 2-3 bulan di depan, sementara agregator sering belum
    // punya. Tanpa ini Januari-Maret kelihatan kosong padahal ada BIGBANG, ENHYPEN,
    // LaLaLa, dan M2M.
    const tambahan = (() => {
      try {
        const isi = fs.readFileSync(process.cwd() + '/public/data/extra-events.json', 'utf8');
        const arr = JSON.parse(isi);
        if (!Array.isArray(arr)) return [] as EventItem[];
        return arr
          .map((r: any) => normalise(r))
          .filter((e: EventItem | null): e is EventItem => e !== null);
      } catch {
        return [] as EventItem[];
      }
    })();

    // Jangan dobel kalau Atlas belakangan juga mengambil acara yang sama.
    const kunci = (e: EventItem) =>
      e.title.toLowerCase().replace(/[^a-z0-9]/g, '') + '|' + e.start_datetime.slice(0, 10);
    const sudahAda = new Set(dariApi.map(kunci));
    const tambahanBaru = tambahan.filter((e) => !sudahAda.has(kunci(e)));
    if (tambahanBaru.length) {
      console.log(`[events] ${tambahanBaru.length} acara tambahan dari sumber resmi`);
    }


    // Satu acara bisa masuk dua kali dari dua sumber: "DWP 2026" (Loket, ada harga)
    // dan "Djakarta Warehouse Project" (situs resmi, tanpa harga). Di halaman hari
    // ini keduanya tampil berdampingan, jadi pengunjung mengira ada dua acara.
    // Pasangan yang sudah dicek manual ada di public/data/duplikat.json: entri
    // kedua dibuang dari daftar, tautan resminya dipindah ke entri utama.
    const duplikat = (() => {
      try {
        const isi = fs.readFileSync(process.cwd() + '/public/data/duplikat.json', 'utf8');
        const arr = JSON.parse(isi);
        return Array.isArray(arr) ? arr : [];
      } catch {
        return [] as any[];
      }
    })();
    const resmiUntuk = new Map<string, string>();
    const buang = new Set<string>();
    for (const d of duplikat) {
      if (!d?.slug || !d?.utama) continue;
      buang.add(d.slug);
      if (d.resmi) resmiUntuk.set(d.utama, d.resmi);
    }
    const events = (buang.size
      ? [...dariApi, ...tambahanBaru]
          .filter((e) => !buang.has(e.slug))
          .map((e) => (resmiUntuk.has(e.slug) ? { ...e, url_resmi: resmiUntuk.get(e.slug) } : e))
      : [...dariApi, ...tambahanBaru]) as EventItem[];
    // Sebagian acara memang berjalan berminggu-minggu: sirkus 19 Des-3 Jan, pameran
    // sebulan. Heuristik 7 hari menganggapnya "masa berlaku tiket" sehingga halaman
    // menulis satu tanggal dan JSON-LD mengirim endDate hari yang sama. Daftar
    // pengecualian yang sudah dicek manual ada di public/data/rentang-nyata.json.
    const rentangNyata = (() => {
      try {
        const arr = JSON.parse(fs.readFileSync(process.cwd() + '/public/data/rentang-nyata.json', 'utf8'));
        return new Set<string>(Array.isArray(arr) ? arr : []);
      } catch {
        return new Set<string>();
      }
    })();
    if (rentangNyata.size) {
      for (const e of events as EventItem[]) {
        if (rentangNyata.has(e.slug)) e.rentang_nyata = true;
      }
    }

    // Sampul tipografi untuk acara tanpa poster (dibuat scripts/adaacara_img.mjs).
    let SAMPAUL: Record<string, string> = {};
    try {
      SAMPAUL = JSON.parse(fs.readFileSync(process.cwd() + '/public/data/gen-covers.json', 'utf8'));
    } catch {
      SAMPAUL = {};
    }
    for (const e of events) {
      if (!e.image && SAMPAUL[e.slug]) {
        e.image = SAMPAUL[e.slug];
        e.imageLarge = SAMPAUL[e.slug];
      }
    }
    // Skor rendah bukan vonis "sampah". Kasus nyata: My Chemical Romance di Jakarta
    // dapat skor 0 cuma karena nggak ada gambarnya, padahal konser besar dan
    // datanya lengkap. Jadi yang dipakai itu kelengkapan data, bukan angkanya.
    //
    // Dibuang kalau: deskripsi terlalu tipis atau nggak ada link resmi (pengunjung
    // nggak bisa berbuat apa-apa), atau judulnya jelas acara internal/kursus.
    const SAMPAH = /\b(bootcamp|ielts|toefl|mcu|medical check|training|assessment|webinar|online course)\b/i;
    const layak = (e: EventItem) => {
      const desk = (e.description || '').trim().length;
      const adaLink = !!e.url;
      const judulKotor = SAMPAH.test(e.title);
      if (judulKotor && (e.quality_score ?? 0) < 60) return false;
      return desk >= 60 && adaLink;
    };
    // Skor >= 40 lolos seperti sebelumnya. Skor rendah cuma lolos kalau datanya
    // lengkap. Jangan dibalik: event bagus yang deskripsinya pendek jangan ikut dibuang.
    const bersih = events.filter((e) => {
      if (acaraUjiCoba(e)) return false;
      const q = e.quality_score;
      if (q !== null && q >= 40) return true;
      return layak(e);
    });
    const dibuang = events.length - bersih.length;
    // Urutan: slug unik dulu (URL yang sudah live nggak pindah), lalu buang baris
    // kembar, baru beri pembeda deskripsi. Hasilnya satu himpunan untuk semua
    // halaman: daftar kartu, pageEvents(), sitemap, dan kalender nggak bisa lagi
    // menaut ke halaman yang tidak dibangun.
    const unik = beriPembeda(satuPerAcara(unikSlug(bersih)));
    const ditandai = bersih.length - unik.length;
    console.log(
      `[events] ${unik.length} event dipakai (${mentah.length} mentah, ${dibuang} dibuang karena skor/kelengkapan, ${ditandai} kembar/bentrok slug)`
    );
    // P59: simpan feed lengkap build ini. /root/tools/adaacara_feed_archive.py membacanya
    // setelah build untuk mencatat event mana yang benar-benar live, supaya kalau Atlas
    // berhenti mengirim event itu, halamannya bisa dibangun ulang sebagai arsip noindex.
    // Ditulis di root situs (bukan src/public) supaya tidak memicu rebuild tiap jam.
    try {
      fs.writeFileSync(process.cwd() + '/.feed-live.json', JSON.stringify(unik));
    } catch (err) {
      console.warn(`[events] gagal menulis .feed-live.json: ${(err as Error).message}`);
    }
    return unik;
  } catch (err) {
    console.warn(`[events] GAGAL ambil data dari ${API_URL}: ${(err as Error).message}. Build lanjut dengan daftar kosong.`);
    return [];
  }
}

// Sekali fetch per build, semua halaman pakai hasil yang sama.
export function fetchEvents(): Promise<EventItem[]> {
  if (!pending) pending = load();
  return pending;
}

// Judul untuk tab browser + hasil Google. Tanggal sengaja tidak dimasukkan:
// di SERP cuma ada ~60 karakter, dan tanggal sudah tampil di halaman.
// Prioritas: nama acara dulu, lalu kota, brand paling akhir kalau masih muat.
// Pengecualian: kalau satu pementasan punya beberapa jadwal dan judul sumbernya
// sama persis, dua halaman jadi punya title tag identik (BIGBANG 16 & 17 Jan).
// Dalam kasus itu pemanggil mengirim tanggalPendek ("16 Jan 2027") dan tanggal
// itu WAJIB ikut, walau nama acaranya harus dipotong.
// P72: banyak nama acara SUDAH menyebut kotanya ("Practical Philosophy Meetup - Bali",
// "OGFC AT JAKARTA", "МУМИЙ ТРОЛЛЬ - LIVE IN BALI"), jadi menempelkan " di <kota>" bikin
// judul menulis kota dua kali dan memakan 7-11 karakter dari anggaran 60. Dedupe P20 dulu
// cuma jalan di jalur tanggalPendek, jadi jalur biasa masih dobel. Cocokkan per kata utuh:
// "Balinese" atau "Djakarta" bukan sebutan kota, jadi keduanya tetap dapat " di <kota>".
export function sebutKota(nama: string, kota: string): boolean {
  const n = (nama || '').toLowerCase();
  const k = (kota || '').replace(/\s+/g, ' ').trim().toLowerCase();
  if (!k) return false;
  const polaKota = k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/ /g, '\\s+');
  return new RegExp(`(?<![\\p{L}\\p{N}])${polaKota}(?![\\p{L}\\p{N}])`, 'u').test(n);
}

export function serpTitle(
  nama: string,
  kota?: string,
  tanggal?: string,
  tanggalPendek?: string,
  harga?: string
): string {
  const bersih = cleanText(nama).replace(/\s+/g, ' ').trim();
  const kotaBersih = cleanText(kota || '').replace(/\s+/g, ' ').trim();
  // Kota hanya ditambahkan kalau nama acaranya belum menyebut kota itu (P72).
  const dasar =
    kotaBersih && !sebutKota(bersih, kotaBersih) ? `${bersih} di ${kotaBersih}` : bersih;
  const tgl = (tanggal || '').trim();
  const tglRingkas = (tanggalPendek || '').trim();
  const token = (harga || '').trim();
  // Tanggal tanpa jam: "28 Nov, 14.00" -> "28 Nov". Jam dilepas lebih dulu supaya hook
  // harga tetap muat tanpa membuang tanggalnya (P81).
  const tglHari = tgl.replace(/,\s*\d{1,2}[.:]\d{2}\s*$/, '').trim();
  // Tanggal pendek dipakai lebih dulu: satu acara bisa punya beberapa jadwal,
  // dan tanpa tanggal judulnya jadi kembar persis di mata Google.
  const kandidat = [
    tgl && token ? `${dasar} · ${tgl} · ${token}` : '',
    tglHari && token ? `${dasar} · ${tglHari} · ${token}` : '',
    tgl ? `${dasar} · ${tgl}` : '',
    tglRingkas ? `${dasar} · ${tglRingkas}` : '',
    token ? `${dasar} · ${token}` : '',
    `${dasar} | AdaAcara`,
  ].filter(Boolean);
  for (const k of kandidat) {
    if (k.length <= 60) return k;
  }

  // Ujung nama yang menggantung ("... TOUR IN", "di") dibuang setelah dipotong.
  const rapikan = (s: string) =>
    s
      .replace(/[\s,;:\-–—|·]+$/, '')
      .replace(/\s+(di|in|at|on|for|the|of|and|&|x|ke|dan)$/i, '')
      .replace(/[\s,;:\-–—|·&]+$/, '');

  if (tglRingkas) {
    const akhiran = ` · ${tglRingkas}`;
    // dasar sudah bebas dobel kota (P72), jadi cukup satu kandidat.
    if ((dasar + akhiran).length <= 60) return `${dasar}${akhiran}`;
    const sisa = 60 - akhiran.length;
    const potong = rapikan(dasar.slice(0, sisa).replace(/\s+\S*$/, ''));
    if (potong.length >= 10) return `${potong}${akhiran}`;
  }

  if (dasar.length <= 60) return dasar;
  const potong = rapikan(dasar.slice(0, 57).replace(/\s+\S*$/, ''));
  return `${potong}...`;
}

// P71: judul halaman arsip.
// Skema lama menempelkan status di BELAKANG ("<nama> | Tidak tersedia"), jadi nama acara
// harus dipotong lebih dulu dan sisa potongannya sering menggantung di kata sambung
// ("... DJ Aviva di | Tidak tersedia", "... Nusa Penida + | Sudah lewat"), sementara
// brand "AdaAcara" hilang sama sekali di 25 judul arsip yang dasarnya tidak lewat
// judulHalaman(). Sekarang status di DEPAN dan brand di BELAKANG: yang boleh terpotong
// hanya nama acara, status + brand selalu utuh, dan ujung nama yang menggantung dibuang.
// Satu kata "Arsip" dipakai untuk dua status arsip (lewat / tidak ada di katalog) supaya
// nama acara dapat 43 karakter, bukan 34; bedanya dijelaskan di deskripsi & catatan halaman.
export function judulArsip(nama: string, kota: string | undefined, batas = 60): string {
  const depan = 'Arsip: ';
  const belakang = ' | AdaAcara';
  const bersih = cleanText(nama || '').replace(/\s+/g, ' ').trim() || 'Acara';
  const kotaBersih = cleanText(kota || '').replace(/\s+/g, ' ').trim();
  // Kota hanya ditambahkan kalau namanya belum menyebut kota itu ("... - Bali di Bali").
  const dasar =
    kotaBersih && !bersih.toLowerCase().includes(kotaBersih.toLowerCase())
      ? `${bersih} di ${kotaBersih}`
      : bersih;
  const sisa = batas - depan.length - belakang.length;
  const rapikan = (s: string) =>
    s
      .replace(/[\s,;:\-–—|·]+$/, '')
      .replace(
        /\s+(di|ke|dari|untuk|dengan|pada|dan|atau|the|with|at|of|and|for|in|on|by|to|x|vs|&|\+)$/i,
        ''
      )
      .replace(/[\s,;:\-–—|·&+]+$/, '');
  if (dasar.length <= sisa) return `${depan}${dasar}${belakang}`;
  // Potong di spasi terakhir, sisakan satu karakter untuk elipsis supaya jelas terpotong.
  let inti = rapikan(dasar.slice(0, sisa).replace(/\s+\S*$/, ''));
  while (inti && inti.length > sisa - 1) inti = rapikan(inti.replace(/\s+\S*$/, ''));
  if (!inti) inti = rapikan(dasar.slice(0, sisa - 1));
  return `${depan}${inti}…${belakang}`;
}

export function sortByDate(events: EventItem[]): EventItem[] {
  return [...events].sort((a, b) => a.start_datetime.localeCompare(b.start_datetime));
}

// P62: 177 dari 1100 entri katalog sudah MULAI tapi belum selesai (masa berlaku tiket,
// kelas harian, promo bulanan, day tour yang bisa dipakai kapan saja). pageEvents()
// tetap membangunnya karena isPast() melihat end_datetime, tapi sortByDate() mengurutkan
// pakai start_datetime, jadi acara seperti ini menumpuk paling atas dengan tanggal mulai
// yang sudah lewat berbulan-bulan: 563 dari 1097 halaman detail membuka blok
// "Acara lain" dengan baris bertanggal masa lalu (terburuk 318 hari, YACHT TOUR
// 11 Jan 2026 yang masih berlaku sampai 11 Des 2026). Pembaca melihat tanggal lewat
// tanpa tahu acaranya masih bisa dipakai.
export function sedangBerlangsung(event: EventItem, now: Date = new Date()): boolean {
  const mulai = new Date(event.start_datetime).getTime();
  const akhir = new Date(event.end_datetime || event.start_datetime).getTime();
  if (isNaN(mulai) || isNaN(akhir)) return false;
  return mulai <= now.getTime() && akhir >= now.getTime();
}

// Urutan "sesi berikutnya": acara yang sedang berlangsung dianggap berjalan HARI INI,
// jadi tidak ada lagi yang dipimpin tanggal mulai lama. Di antara sesama acara yang
// sedang berlangsung, yang paling cepat berakhir tampil lebih dulu (paling mendesak),
// lalu acara bertanggal mendatang urut tanggal seperti biasa. Tanpa tie-break eksplisit
// urutannya ikut urutan feed (berat Bali), jadi dipakai slug sebagai kunci terakhir.
export function sortBySesi(events: EventItem[], now: Date = new Date()): EventItem[] {
  const ms = (iso?: string | null): number => {
    const t = iso ? new Date(iso).getTime() : NaN;
    return isNaN(t) ? Number.MAX_SAFE_INTEGER : t;
  };
  const kini = now.getTime();
  return [...events].sort((a, b) => {
    const mulaiA = ms(a.start_datetime);
    const mulaiB = ms(b.start_datetime);
    const jalanA = mulaiA <= kini;
    const jalanB = mulaiB <= kini;
    if (jalanA !== jalanB) return jalanA ? -1 : 1;
    if (jalanA) {
      const bedaAkhir = ms(a.end_datetime || a.start_datetime) - ms(b.end_datetime || b.start_datetime);
      if (bedaAkhir) return bedaAkhir;
    }
    if (mulaiA !== mulaiB) return mulaiA - mulaiB;
    return a.slug.localeCompare(b.slug);
  });
}

// P64: hub kota BALI dibuka dengan 161 kartu tiket/pass yang bisa dipakai kapan saja
// (spa pass, beach club, playground harian, yacht tour bertiket tahunan) karena sortByDate
// mengurutkan pakai start_datetime yang jatuh di bulan-bulan lalu. Acara bertanggal pertama
// baru muncul di posisi 162 dari 828, jadi pengunjung yang mencari "acara Bali minggu ini"
// tidak melihat satu pun acara bertanggal. Daftar TIDAK difilter (semua acara tetap tampil),
// hanya dipisah: yang bertanggal dulu, yang berlaku terus di blok sendiri di bawah, dengan
// keterangan bahwa tiketnya dipakai kapan saja selama masa berlaku.
export function pisahBerlakuTerus(
  events: EventItem[],
  now: Date = new Date()
): { jadwal: EventItem[]; berlakuTerus: EventItem[] } {
  const jadwal: EventItem[] = [];
  const berlakuTerus: EventItem[] = [];
  for (const e of events) {
    const r = rentangAcara(e.start_datetime, e.end_datetime, !!e.rentang_nyata);
    // Jendela panjang yang SUDAH berjalan = pass/tiket harian. Jendela panjang yang
    // belum mulai (festival 10 hari) tetap acara bertanggal, bukan pass.
    if (r.jendela && sedangBerlangsung(e, now)) berlakuTerus.push(e);
    else jadwal.push(e);
  }
  return { jadwal: sortBySesi(jadwal, now), berlakuTerus: sortBySesi(berlakuTerus, now) };
}

// P79: halaman pencarian statis. /cari/ selama ini cuma shell + JavaScript: HTML-nya
// kosong sebelum JS jalan, jadi Google tidak pernah melihat satu pun hasil, padahal
// SearchAction di JSON-LD menunjuk ke sana. Sekarang daftar hasil juga dirender saat
// build untuk kueri populer (/cari/konser/, /cari/gratis/, dst), dan aturan cocoknya
// satu tempat: normal() + teksCari() di bawah dipakai halaman statis itu DAN ditiru
// persis oleh skrip di /cari/, jadi angka di judul halaman = jumlah baris yang tampil.
//
// Normalisasi: NFD memisahkan aksen jadi tanda gabung (U+0300-U+0366) lalu dibuang,
// apostrof tipografis/lurus dibuang dari dua sisi. Tanpa ini "pokemon" tidak menemukan
// "Pokémon" dan "cafe" cuma dapat 8 dari 34 (P51).
export function normalCari(teks: string): string {
  return String(teks || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[\u2018\u2019\u02bc'`\u00b4]/g, '')
    .toLowerCase();
}

// Teks yang dicari: judul, venue, kota, kategori mentah (slug), dan label harga.
// Label harga ikut supaya "gratis" benar-benar menemukan tiket gratis, bukan cuma
// acara yang kebetulan menulis kata gratis di judulnya.
export function teksCari(event: EventItem): string {
  return normalCari(
    `${event.title} ${event.venue?.name || ''} ${event.city} ${(event.category || []).join(',')} ${priceInfo(event).label}`
  );
}

// Alias pencarian: pengunjung mengetik kata Indonesia sehari-hari ("natal", "musik",
// "bazar", "anak"), katalognya sering berbahasa Inggris ("Christmas", "Konser",
// "Market", "Kids"). Sebelum ini "natal" cuma menemukan 4 dari 67 acara Natal dan
// "musik" 2 dari 206 konser. Tiap kata di kueri jadi satu grup: cocok kalau salah
// satu alternatifnya ada. Frasa (pakai spasi) dicek lebih dulu sebelum dipecah.
export const ALIAS_CARI: Record<string, string[]> = {
  natal: ['christmas', 'xmas', 'noel'],
  christmas: ['natal', 'xmas', 'noel'],
  xmas: ['natal', 'christmas'],
  noel: ['natal', 'christmas'],
  'tahun baru': ['new year', 'nye'],
  'malam tahun baru': ['new year', 'nye', 'tahun baru'],
  'new year': ['tahun baru', 'nye'],
  musik: ['konser', 'music'],
  konser: ['musik', 'music'],
  music: ['musik', 'konser'],
  bazar: ['bazaar', 'pasar', 'market'],
  bazaar: ['bazar', 'pasar', 'market'],
  pasar: ['bazar', 'bazaar', 'market'],
  market: ['pasar', 'bazar', 'bazaar'],
  anak: ['kids', 'kid', 'children', 'keluarga'],
  kids: ['anak', 'children', 'keluarga'],
  keluarga: ['anak', 'kids', 'family'],
  pameran: ['exhibition', 'expo', 'jiexpo'],
  expo: ['pameran', 'exhibition', 'jiexpo'],
  malam: ['night'],
  night: ['malam'],
  pesta: ['party'],
  party: ['pesta'],
  tari: ['dance'],
  dance: ['tari'],
  film: ['movie', 'cinema'],
  lari: ['run', 'jogging', 'marathon'],
  run: ['lari', 'jogging'],
};

// Pecah kueri jadi grup alternatif. Kueri kosong balikin daftar kosong (artinya
// tampilkan semua), sama seperti perilaku cariAcara sebelumnya.
export function grupCari(kata: string): string[][] {
  let sisa = ' ' + normalCari(kata).replace(/\s+/g, ' ').trim() + ' ';
  const grup: string[][] = [];
  const frasa = Object.keys(ALIAS_CARI)
    .filter((k) => k.includes(' '))
    .sort((a, b) => b.length - a.length);
  for (const k of frasa) {
    if (sisa.includes(' ' + k + ' ')) {
      grup.push([k, ...ALIAS_CARI[k]]);
      sisa = sisa.split(' ' + k + ' ').join(' ');
    }
  }
  for (const tok of sisa.trim().split(/\s+/).filter(Boolean)) {
    grup.push([tok, ...(ALIAS_CARI[tok] || [])]);
  }
  return grup;
}

// Kueri ini pakai alias? Dipakai halaman /cari/ untuk menulis "mirip" bukan "cocok".
export function pakaiAlias(kata: string): boolean {
  return grupCari(kata).some((g) => g.length > 1);
}

export function cocokKata(isi: string, t: string): boolean {
  // Token pendek (4 huruf ke bawah) wajib mulai kata: lari tidak kena Scholarify,
  // tari tidak kena Ashtari. Token panjang tetap substring (WeddingMarket).
  // Kueri expo/pameran tetap menemukan venue JiExpo lewat alias jiexpo.
  if (t.length >= 5) return isi.includes(t);
  let i = isi.indexOf(t);
  while (i !== -1) {
    if (i === 0 || !/[a-z0-9]/.test(isi[i - 1])) return true;
    i = isi.indexOf(t, i + 1);
  }
  return false;
}
export function cariAcara(events: EventItem[], kata: string): EventItem[] {
  const grup = grupCari(kata);
  if (!grup.length) return events;
  return events.filter((e) => {
    const isi = teksCari(e);
    return grup.every((g) => g.some((t) => cocokKata(isi, t)));
  });
}

// Daftar dasar pencarian: acara bertanggal dulu, pass yang sedang berjalan di belakang,
// sama seperti /data/events.json (P66) supaya hasil statis dan hasil JS berurutan sama.
export function basisCari(events: EventItem[], now: Date = new Date()): EventItem[] {
  const { jadwal, berlakuTerus } = pisahBerlakuTerus(pageEvents(events), now);
  return [...jadwal, ...berlakuTerus];
}

export interface KueriCari {
  slug: string;
  kata: string;
  judul: string;
  // Kueri yang tetap dibangun (URL-nya sudah hidup, jangan ditinggal 404) tapi tidak
  // dipromosikan: tidak masuk chip "Pencarian populer" dan halamannya noindex.
  // Dipakai untuk kueri yang hasilnya banyak salah tangkap karena pencocokan substring.
  noindex?: boolean;
}

// Daftar kueri yang dibangun sebagai halaman. Dipilih dari angka katalog (probe siklus
// 26 Nov: konser 217, festival 133, komunitas 110, gratis 107, yoga 78, workshop 75,
// kuliner 59, olahraga 53, teater 41, religi 34, keluarga 29, pameran 10), bukan dari
// daftar contoh pesan. Kueri yang hasilnya tinggal sedikit tetap dibangun (URL tidak
// boleh lahir lalu mati) tapi di-noindex sampai >= 8 hasil.
//
// "tari" dan "expo" sengaja noindex: pencarian memakai cocok-substring, jadi "tari"
// menangkap 10 dari 12 hasil dari venue "Ashtari Yoga" (Ash-TARI) dan "expo" cuma
// mengulang "pameran" lewat nama venue "Jakarta International Expo". Halamannya tetap
// 200 supaya URL yang sudah live tidak mendadak 404, tapi tidak dilepas ke indeks.
export const KUERI_POPULER: KueriCari[] = [
  { slug: 'konser', kata: 'konser', judul: 'Konser' },
  { slug: 'festival', kata: 'festival', judul: 'Festival' },
  { slug: 'komunitas', kata: 'komunitas', judul: 'Komunitas' },
  { slug: 'gratis', kata: 'gratis', judul: 'Gratis' },
  { slug: 'yoga', kata: 'yoga', judul: 'Yoga' },
  { slug: 'workshop', kata: 'workshop', judul: 'Workshop' },
  { slug: 'kuliner', kata: 'kuliner', judul: 'Kuliner' },
  { slug: 'olahraga', kata: 'olahraga', judul: 'Olahraga' },
  { slug: 'teater', kata: 'teater', judul: 'Teater' },
  { slug: 'keluarga', kata: 'keluarga', judul: 'Keluarga' },
  { slug: 'religi', kata: 'religi', judul: 'Religi' },
  { slug: 'pameran', kata: 'pameran', judul: 'Pameran' },
  // Musim Natal: pengunjung mengetik "natal" (79 acara lewat alias christmas/xmas/noel),
  // jadi halaman statis ini punya isi nyata, bukan cuma satu-dua judul berbahasa Indonesia.
  { slug: 'natal', kata: 'natal', judul: 'Natal' },
  { slug: 'tari', kata: 'tari', judul: 'Tari', noindex: true },
  { slug: 'expo', kata: 'expo', judul: 'Expo', noindex: true },
];

// Yang dipromosikan di chip /cari/ dan di halaman pencarian lain.
export const KUERI_TAUTAN: KueriCari[] = KUERI_POPULER.filter((q) => !q.noindex);

// Ambang index buat halaman pencarian. Di bawah ini halaman tetap 200 tapi noindex,
// karena daftar 2-3 baris tidak layak jadi hasil pencarian Google.
export const MIN_HASIL_CARI = 8;

// Cache hasil pencarian per build: getStaticPaths dan isi halaman memanggil ini dengan
// daftar event yang sama, jadi jangan dihitung ulang 12 kali untuk 12 kueri.
let cacheCari: { sumber: EventItem[]; peta: Map<string, EventItem[]> } | null = null;

export function hasilKueri(events: EventItem[], kata: string): EventItem[] {
  if (!cacheCari || cacheCari.sumber !== events) {
    const dasar = basisCari(events);
    cacheCari = { sumber: events, peta: new Map() };
    for (const q of KUERI_POPULER) cacheCari.peta.set(q.kata, cariAcara(dasar, q.kata));
  }
  return cacheCari.peta.get(kata) || cariAcara(basisCari(events), kata);
}

// Cache hasil judulHalaman() untuk satu build (lihat komentar di fungsinya).
let judulCache: { sumber: EventItem[]; hasil: Map<string, string> } | null = null;

// Title tab browser wajib unik per halaman, dan tabrakan baru kelihatan SETELAH
// nama dipotong 60 karakter. Satu pementasan dengan dua jadwal (Matinee 2pm /
// Evening 7.30pm) judul sumbernya beda, tapi bagian pembedanya ada di ujung yang
// kepotong, jadi dua halaman keluar dengan title identik di SERP.
// Di sini judul dihitung untuk semua halaman sekaligus: hanya halaman yang
// benar-benar bentrok diberi pembeda, jadi title yang sudah terindeks dan tidak
// bentrok tidak ikut berubah.
export function judulHalaman(events: EventItem[]): Map<string, string> {
  // Satu build memanggil ini dari 125+ halaman. Cache per daftar event supaya
  // kerja dan log cuma sekali, bukan 125 kali.
  if (judulCache && judulCache.sumber === events) return judulCache.hasil;
  const halaman = pageEvents(events);
  // Judul dasar = persis yang dipakai halaman sebelum ini (tanggal penuh ikut
  // kalau muat 60 karakter), supaya halaman yang tidak bentrok tidak berubah.
  // Acara multi-hari (mis. 25-31 Des) tidak menampilkan jam di halamannya, jadi
  // title juga tidak membawa jam mulai: "25 Des, 02.25" terbaca seperti acara
  // jam 2 pagi. Jam hanya ikut kalau halamannya memang menampilkan jam.
  const tanggalPanjang = (e: EventItem) => {
    const r = rentangAcara(e.start_datetime, e.end_datetime, !!e.rentang_nyata);
    const multiHari = !r.jendela && (e.end_datetime || e.start_datetime).slice(0, 10) !== e.start_datetime.slice(0, 10);
    const opsi: Intl.DateTimeFormatOptions = {
      day: 'numeric',
      month: 'short',
      timeZone: zonaKota(e.city).tz,
    };
    if (!multiHari) {
      opsi.hour = '2-digit';
      opsi.minute = '2-digit';
    }
    return new Date(e.start_datetime).toLocaleString('id-ID', opsi);
  };
  const dasar = new Map<string, string>();
  for (const e of halaman) dasar.set(e.slug, serpTitle(e.title, e.city, tanggalPanjang(e), undefined, hargaToken(e)));

  // Kelompokkan halaman per title dasar. Grup isi 1 = sudah aman.
  const grup = new Map<string, EventItem[]>();
  for (const e of halaman) {
    const k = dasar.get(e.slug) as string;
    const isi = grup.get(k);
    if (isi) isi.push(e);
    else grup.set(k, [e]);
  }

  const hasil = new Map(dasar);
  const terpakai = new Set<string>();
  for (const [t, isi] of grup) if (isi.length === 1) terpakai.add(t);

  const tanggalPendek = (e: EventItem) =>
    new Date(e.start_datetime).toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      timeZone: zonaKota(e.city).tz,
    });

  for (const [t, isi] of grup) {
    if (isi.length < 2) continue;
    // Beda hari -> tanggal sudah jadi pembeda (BIGBANG 16 & 17 Jan 2027).
    // Hari sama -> jam yang membedakan (BJORN AGAIN 14.00 vs 19.30).
    const bedaHari = new Set(isi.map((e) => e.start_datetime.slice(0, 10))).size > 1;
    const urut = [...isi].sort((a, b) => a.start_datetime.localeCompare(b.start_datetime));
    for (let i = 0; i < urut.length; i++) {
      const e = urut[i];
      const jam = formatTime(e.start_datetime, zonaKota(e.city).tz);
      const tanggal = tanggalPendek(e);
      const kandidat = (bedaHari ? [tanggal, [tanggal, jam].filter(Boolean).join(' '), jam] : [jam, [tanggal, jam].filter(Boolean).join(' '), tanggal])
        .filter(Boolean);
      let judul = '';
      for (const pembeda of kandidat) {
        const coba = serpTitle(e.title, e.city, undefined, pembeda, hargaToken(e));
        if (!terpakai.has(coba)) {
          judul = coba;
          break;
        }
      }
      // Jaring terakhir: kalau tanggal dan jam sama, pakai ujung slug sebagai pembeda.
      if (!judul) {
        const ujung = e.slug.split('-').slice(-1)[0];
        judul = serpTitle(e.title, e.city, undefined, `${kandidat[0] || ''} ${ujung}`.trim(), hargaToken(e));
      }
      hasil.set(e.slug, judul);
      terpakai.add(judul);
    }
  }

  const dup = halaman.length - new Set(hasil.values()).size;
  if (dup > 0) console.warn(`[events] masih ada ${dup} title tab dobel setelah pembeda`);
  judulCache = { sumber: events, hasil };
  return hasil;
}

// Satu pementasan sering dipecah sumber jadi beberapa baris (Show 1..4). Di daftar,
// orang cukup lihat sekali - jadwal lain muncul di halaman detail. Tanpa ini,
// homepage keisi tiga kartu yang isinya sama dan kelihatan seperti situs mesin.
export function showKey(e: EventItem): string {
  // series_key dari Atlas otoritatif: satu pementasan dengan 3 jadwal punya
  // series yang sama, dan dua acara beda nggak akan ketuker walau judulnya mirip.
  // Fallback ke judul+venue buat data lama yang belum punya series_key.
  if (e.series_key) {
    // Atlas kadang menulis seri yang sama dengan tanda hubung berbeda
    // (brightspotutopia-2026 vs brightspot-utopia-2026), sehingga satu festival
    // tampil dua kartu di beranda dan di hari-ini. Kunci dinormalkan dulu.
    const seri = e.series_key.toLowerCase().replace(/[^a-z0-9]+/g, "");
    if (seri) return `series:${seri}`;
  }
  return `${(e.title || '').toLowerCase()}|${(e.venue?.name || '').toLowerCase()}`;
}

export function collapseShows(events: EventItem[]): EventItem[] {
  const pilih = new Map<string, EventItem>();
  const jumlah = new Map<string, number>();
  for (const e of events) {
    const k = showKey(e);
    jumlah.set(k, (jumlah.get(k) || 0) + 1);
    const ada = pilih.get(k);
    if (!ada || e.start_datetime < ada.start_datetime) pilih.set(k, e);
  }
  return [...pilih.values()].map((e) => ({ ...e, show_count: jumlah.get(showKey(e)) || 1 }));
}

// Acara lain di tempat yang sama. venue.slug dari Atlas belum ada, jadi
// dicocokkan dari nama venue yang dinormalisasi. Nama generik ("Jakarta",
// "online", "TBA") ditolak — blok "acara lain di Jakarta" cuma nyampah.
export function sameVenue(events: EventItem[], event: EventItem): EventItem[] {
  const rapikan = (s: any) =>
    String(s || '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, ' ')
      .trim();
  const kunci = rapikan(event.venue?.name);
  if (kunci.length < 6) return [];
  if (/^(jakarta|indonesia|online|zoom|tba|unknown|jakarta pusat|jakarta selatan|jakarta barat|jakarta timur|jakarta utara)$/.test(kunci)) return [];
  if (kunci.startsWith('online')) return [];
  const kunciAcara = showKey(event);
  return events.filter(
    (e) =>
      e.slug !== event.slug &&
      showKey(e) !== kunciAcara &&
      rapikan(e.venue?.name) === kunci &&
      !isPast(e),
  );
}

export function siblingShows(events: EventItem[], event: EventItem): EventItem[] {
  const k = showKey(event);
  return events
    .filter((e) => e.id !== event.id && showKey(e) === k)
    .sort((a, b) => a.start_datetime.localeCompare(b.start_datetime));
}

// Backend sekarang 8+ kota. Situs ini struktur URL-nya Jakarta, jadi semua halaman
// listing wajib disaring. "Jakarta Barat"/"Jakarta Selatan" tetap dihitung Jakarta.
export function isJakartaCity(city: string): boolean {
  return /^jakarta\b/i.test((city || '').trim());
}

export function jakartaEvents(events: EventItem[]): EventItem[] {
  return events.filter((e) => isJakartaCity(e.city));
}

// Versi untuk halaman daftar: satu pementasan = satu kartu.
export function jakartaShows(events: EventItem[]): EventItem[] {
  return collapseShows(jakartaEvents(events));
}

export function slugifyCity(nama: string): string {
  return (nama || '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export interface CityEntry {
  nama: string;
  slug: string;
  count: number;
}

/**
 * Kota yang layak dapat halaman: minimal `min` acara mendatang.
 * Dihitung dari event yang sudah lolos quality gate, bukan dari facets backend,
 * supaya angka yang tampil sama dengan isi halamannya.
 */
export function citiesOf(events: EventItem[], min = 5): CityEntry[] {
  const peta = new Map<string, number>();
  for (const e of events) {
    if (isPast(e)) continue;
    const nama = (e.city || '').trim();
    if (!nama) continue;
    peta.set(nama, (peta.get(nama) || 0) + 1);
  }
  return [...peta.entries()]
    .filter(([, n]) => n >= min)
    .map(([nama, count]) => ({ nama, slug: slugifyCity(nama), count }))
    .sort((a, b) => b.count - a.count);
}

export interface PriceSplit {
  nama: string;
  slug: string;
  gratis: number;
  berbayar: number;
  /** Layak diindeks: kedua sisi >= 3 DAN total kota >= 10. */
  layak: boolean;
}

// Ambang hub kota yang layak diindeks (P44). Hub dibangun untuk semua kota ber-acara,
// tapi yang acaranya < 3 cukup noindex + keluar sitemap: 1-2 acara bukan halaman kota
// yang berguna buat Google, dan URL-nya tetap hidup supaya tidak mendadak 404.
export const MIN_ACARA_KOTA = 3;

/**
 * Semua kota yang punya hub (P44), selain Jakarta (punya /jakarta/ sendiri).
 *
 * Dulu rute [kota] cuma membangun kota dengan >= 5 acara, jadi /tangerang/ HILANG 404
 * begitu acaranya turun ke 4 padahal URL itu sudah live dan kemungkinan terindeks.
 * Sekarang hub dibangun untuk kota dengan >= 1 acara dan gerbang kualitasnya pindah ke
 * noindex (< MIN_ACARA_KOTA), pola yang sama dengan [kota]/[harga] dan [kota]/[bulan].
 * Sumber angka = event mendatang yang lolos quality gate (citiesOf), bukan facets backend.
 */
export function cityHubs(events: EventItem[]): CityEntry[] {
  return citiesOf(events, 1).filter((c) => !isJakartaCity(c.nama));
}

// Ambang halaman pecahan harga, sama dengan ambang halaman kategori tipis.
export const MIN_ACARA_HARGA = 3;
// Ambang total acara kota supaya pecahannya bukan salinan hub kota.
export const MIN_TOTAL_HARGA = 10;

/**
 * Pecahan gratis/berbayar untuk kota yang punya hub (P38), seperti /jakarta/gratis/.
 *
 * Halaman dibangun untuk SEMUA kota ber-hub (non-Jakarta) dan tiap sisi, tapi
 * hanya diindeks kalau kedua sisi >= 3 acara DAN total kota >= 10. Dua lapis itu
 * perlu: (1) sisi tipis / salinan hub kota (Bogor 0 gratis, 7 berbayar) tidak
 * layak jadi halaman indeks, (2) kalau halaman cuma dibangun saat syaratnya
 * terpenuhi, satu acara lewat bikin URL yang sudah live hilang 404. Dengan cara
 * ini URL-nya stabil, yang tipis cukup di-noindex dan keluar dari sitemap.
 * Jakarta dilewati: /jakarta/gratis/ dan /jakarta/berbayar/ sudah ada.
 * Hitungan diambil dari pageEvents(), sumber yang sama dengan kartu di halaman
 * kota, supaya angka di judul tidak pernah beda dengan isi halamannya.
 */
export function priceSplitCities(events: EventItem[], min = MIN_ACARA_HARGA): PriceSplit[] {
  const berhub = new Set(
    citiesOf(events, 5)
      .filter((c) => !isJakartaCity(c.nama))
      .map((c) => c.slug)
  );
  const peta = new Map<string, PriceSplit>();
  for (const e of pageEvents(events)) {
    const nama = (e.city || '').trim();
    if (!nama || isJakartaCity(nama)) continue;
    const slug = slugifyCity(nama);
    if (!slug || !berhub.has(slug)) continue;
    const entri = peta.get(slug) || { nama, slug, gratis: 0, berbayar: 0, layak: false };
    if (isFree(e)) entri.gratis += 1;
    else if ((e.price?.min ?? null) !== null) entri.berbayar += 1;
    peta.set(slug, entri);
  }
  return [...peta.values()]
    .map((c) => ({
      ...c,
      layak: c.gratis >= min && c.berbayar >= min && c.gratis + c.berbayar >= MIN_TOTAL_HARGA,
    }))
    .sort((a, b) => b.gratis + b.berbayar - (a.gratis + a.berbayar));
}

/** Isi halaman pecahan harga satu kota: predikatnya harus sama dengan priceSplitCities. */
export function hargaShows(events: EventItem[], kotaSlug: string, harga: 'gratis' | 'berbayar'): EventItem[] {
  const daftar = pageEvents(events).filter((e) => slugifyCity(e.city) === kotaSlug);
  return daftar.filter((e) =>
    harga === 'gratis' ? isFree(e) : !isFree(e) && (e.price?.min ?? null) !== null
  );
}

// ---------- Bulan per kota (non-Jakarta) ----------
export interface CityMonth {
  nama: string;
  slug: string;
  bulan: string;
  jumlah: number;
  /** Layak diindeks: >= `min` acara mendatang di bulan itu. */
  layak: boolean;
}

/**
 * Hub bulan untuk kota besar selain Jakarta (Jakarta sudah punya
 * /jakarta/[bulan]/). Bali punya ~640 acara mendatang dalam satu halaman 760 KB
 * tanpa satu pun pintu masuk per bulan, jadi pengunjung nggak punya cara melihat
 * "yang Desember saja".
 *
 * Halaman dibangun untuk SEMUA bulan yang masih punya acara (bukan cuma yang
 * >= 3) supaya URL yang sudah live nggak mendadak 404 waktu satu bulan menipis,
 * persis pola P38. Yang tipis (< MIN_ACARA_PER_BULAN) cukup noindex dan keluar
 * dari sitemap lewat sitemap_prune.py.
 * Hitungan dari pageEvents(), sumber yang sama dengan kartu di halamannya.
 */
export function monthSplitCities(events: EventItem[], min = MIN_ACARA_PER_BULAN): CityMonth[] {
  // Dulu cuma kota dengan >= 5 acara yang punya halaman bulan. Akibatnya Bogor
  // (3 acara Desember) dan Depok (2) 404 di /bogor/2026-12/ dan /depok/2026-12/,
  // padahal acaranya ada. Sekarang semua kota ber-hub dapat halaman bulan; yang
  // isinya tipis tetap noindex lewat `layak` di bawah.
  const berhub = new Set(
    citiesOf(events, 1)
      .filter((c) => !isJakartaCity(c.nama))
      .map((c) => c.slug)
  );
  // Bulan yang sudah lewat tetap DIBANGUN (URL yang sempat live nggak boleh
  // mendadak 404) tapi tidak diindeks dan tidak muncul di navigasi. Sebabnya
  // sebagian acara punya end_datetime berupa jendela berlaku (yacht tour
  // 11 Jan - 11 Des), jadi isPast() masih bilang "mendatang".
  const nowKey = monthKey(new Date(Date.now() + 7 * 3600 * 1000).toISOString());
  const peta = new Map<string, CityMonth>();
  for (const e of pageEvents(events)) {
    const nama = (e.city || '').trim();
    if (!nama || isJakartaCity(nama)) continue;
    const slug = slugifyCity(nama);
    if (!slug || !berhub.has(slug)) continue;
    const bulan = monthKey(e.start_datetime);
    if (!bulan) continue;
    const key = `${slug}|${bulan}`;
    const entri = peta.get(key) || { nama, slug, bulan, jumlah: 0, layak: false };
    entri.jumlah += 1;
    peta.set(key, entri);
  }
  return [...peta.values()]
    .map((m) => ({ ...m, layak: m.jumlah >= min && m.bulan >= nowKey }))
    .sort((a, b) => a.slug.localeCompare(b.slug) || a.bulan.localeCompare(b.bulan));
}

/** Isi satu hub bulan kota: predikatnya harus sama dengan monthSplitCities. */
export function bulanShows(events: EventItem[], kotaSlug: string, bulan: string): EventItem[] {
  return pageEvents(events).filter(
    (e) =>
      !isJakartaCity(e.city) &&
      slugifyCity(e.city) === kotaSlug &&
      monthKey(e.start_datetime) === bulan
  );
}

export function bySlug(events: EventItem[], slug: string): EventItem | undefined {
  return events.find((e) => e.slug === slug);
}

export function monthKey(iso: string): string {
  return (iso || '').slice(0, 7); // "2026-10"
}

export function eventsInMonth(events: EventItem[], key: string): EventItem[] {
  return events.filter((e) => monthKey(e.start_datetime) === key);
}

export function slugifyCategory(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

// ---------- Taksonomi kategori ----------
// 10 kategori kanonik dari Atlas. Ini satu-satunya daftar yang boleh muncul di nav,
// pill kategori, dan sitemap. Urutan di sini = urutan tampil (stabil antar build).
export const CANON_CATEGORIES: CategoryMeta[] = [
  { slug: 'konser', label: 'Konser', emoji: '🎵', count: 0 },
  { slug: 'festival', label: 'Festival', emoji: '🎪', count: 0 },
  { slug: 'pameran', label: 'Pameran', emoji: '🖼️', count: 0 },
  { slug: 'teater', label: 'Teater', emoji: '🎭', count: 0 },
  { slug: 'workshop', label: 'Workshop', emoji: '🛠️', count: 0 },
  { slug: 'komunitas', label: 'Komunitas', emoji: '🤝', count: 0 },
  { slug: 'kuliner', label: 'Kuliner', emoji: '🍜', count: 0 },
  { slug: 'olahraga', label: 'Olahraga', emoji: '🏃', count: 0 },
  { slug: 'keluarga', label: 'Keluarga', emoji: '👨‍👩‍👧', count: 0 },
  { slug: 'belanja', label: 'Belanja', emoji: '🛍️', count: 0 },
];

// Label lama dari backend yang artinya sama dengan kategori kanon.
// Ini cuma pemetaan label, bukan filter editorial: event tetap tampil semua.
export const CATEGORY_ALIAS: Record<string, string> = {
  musik: 'konser',
  kreatif: 'workshop',
  pendidikan: 'workshop',
  teknologi: 'workshop',
  // Atlas pakai label "kesehatan" untuk 5 event (seminar/gathering kesehatan).
  // Nggak ada di 10 kanon, dan bikin halaman kategori ke-11 yang tipis. Masuk komunitas.
  kesehatan: 'komunitas',
};

const CANON_BY_SLUG = new Map(CANON_CATEGORIES.map((c) => [c.slug, c]));

export function isCanonCategory(slug: string): boolean {
  return CANON_BY_SLUG.has(slug);
}

// 'musik' -> 'konser', 'workshop' -> 'workshop', 'wisata' -> null.
// null artinya belum ada di taksonomi Atlas: JANGAN dikarang di frontend, lapor ke Atlas.
export function canonicalCategory(raw: string): string | null {
  const slug = slugifyCategory(raw || '');
  if (!slug) return null;
  if (CANON_BY_SLUG.has(slug)) return slug;
  return CATEGORY_ALIAS[slug] ?? null;
}

export function canonMeta(slug: string): CategoryMeta | undefined {
  return CANON_BY_SLUG.get(slug);
}

export function eventsInCategory(events: EventItem[], slug: string): EventItem[] {
  const target = canonicalCategory(slug) || slug;
  return events.filter((e) => e.category.some((c) => canonicalCategory(c) === target));
}

export function categoryEmoji(slug: string): string {
  const canon = canonicalCategory(slug);
  return canon ? CANON_BY_SLUG.get(canon)!.emoji : '🎪';
}

// Label apa adanya dari backend, tanpa dipetakan ke kanon. Dipakai halaman label lama
// supaya judulnya nggak kembar dengan judul halaman kategori kanon.
export function rawCategoryLabel(raw: string): string {
  return (raw || '')
    .trim()
    .split(/\s+/)
    .map((w) => (w ? w.charAt(0).toUpperCase() + w.slice(1) : w))
    .join(' ');
}

// Kategori dari backend disimpan huruf kecil ("festival"). Buat tampilan, kita rapikan jadi "Festival".
// Kalau labelnya punya padanan kanon, label kanon yang dipakai ("musik" tampil sebagai "Konser").
export function categoryLabel(raw: string): string {
  const canon = canonicalCategory(raw);
  if (canon) return CANON_BY_SLUG.get(canon)!.label;
  return rawCategoryLabel(raw);
}

// Cuma 10 kategori kanon yang dihitung. Event yang cuma punya label lama (mis. "kreatif")
// tetap muncul di hub kota dan hub bulan, cuma nggak bikin kategori baru.
// Satu event dihitung sekali per kategori, walau punya dua label alias ke kategori yang sama.
export function categoriesOf(events: EventItem[]): CategoryMeta[] {
  const counts = new Map<string, number>();
  for (const e of events) {
    const unik = new Set<string>();
    for (const raw of e.category) {
      const canon = canonicalCategory(raw);
      if (canon) unik.add(canon);
    }
    for (const canon of unik) counts.set(canon, (counts.get(canon) || 0) + 1);
  }
  return CANON_CATEGORIES.filter((c) => (counts.get(c.slug) || 0) > 0).map((c) => ({
    ...c,
    count: counts.get(c.slug) || 0,
  }));
}

// Label yang belum ada di taksonomi Atlas tapi masih dilayani backend (mis. "wisata").
// Halamannya sudah live, jadi jangan dihapus: tetap dirender, dan dilaporkan ke Atlas
// supaya dipetakan di backend. target = kategori kanon kalau ini alias, null kalau belum dikenal.
export interface UnmappedCategory extends CategoryMeta {
  target: string | null;
}

export function unmappedCategoriesOf(events: EventItem[]): UnmappedCategory[] {
  const map = new Map<string, UnmappedCategory>();
  for (const e of events) {
    for (const raw of e.category) {
      const slug = slugifyCategory(raw);
      if (!slug || isCanonCategory(slug)) continue;
      const found = map.get(slug);
      if (found) {
        found.count += 1;
      } else {
        map.set(slug, {
          slug,
          label: rawCategoryLabel(raw),
          emoji: categoryEmoji(slug),
          count: 1,
          target: CATEGORY_ALIAS[slug] ?? null,
        });
      }
    }
  }
  return [...map.values()].sort((a, b) => b.count - a.count || a.slug.localeCompare(b.slug));
}

// Slug halaman kategori yang statusnya alias (untuk dikeluarkan dari sitemap + noindex).
export function aliasCategorySlugs(): string[] {
  return Object.keys(CATEGORY_ALIAS);
}

export function monthsOf(events: EventItem[]): string[] {
  return [...new Set(events.map((e) => monthKey(e.start_datetime)))].filter(Boolean).sort();
}

// Gate halaman bulanan: bulan yang cuma punya <3 acara mendatang nggak dilepas
// ke indeks. Polanya sama dengan gate kategori. Halaman tetap 200 supaya URL
// yang sudah live nggak mati; yang dicabut cuma izin indeksnya.
// astro.config.mjs memakai predikat yang sama untuk sitemap.
export const MIN_ACARA_PER_BULAN = 3;

export function thinJakartaMonths(events: EventItem[], min = MIN_ACARA_PER_BULAN): string[] {
  const now = new Date();
  const jumlah = new Map<string, number>();
  for (const e of jakartaShows(events)) {
    if (isPast(e, now)) continue;
    const k = monthKey(e.start_datetime);
    if (!k) continue;
    jumlah.set(k, (jumlah.get(k) || 0) + 1);
  }
  return [...jumlah.entries()]
    .filter(([, n]) => n < min)
    .map(([k]) => k)
    .sort();
}

export function monthLabel(key: string): string {
  const [year, month] = key.split('-');
  const name = new Date(Date.UTC(Number(year), Number(month) - 1, 1)).toLocaleDateString('id-ID', {
    month: 'long',
    timeZone: 'UTC',
  });
  return `${name} ${year}`;
}

// ---------- Harga ----------
// Backend nggak kirim label gratis / teks tanggal, jadi dua-duanya diturunkan di sini.
// price.min === 0 -> gratis. min & max dua-duanya null -> harga belum diumumkan.
export type PriceKind = 'free' | 'paid' | 'unknown';

const idr = (n: number) =>
  new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(n);

export function priceInfo(event: EventItem): { kind: PriceKind; label: string; note: string } {
  const min = event.price?.min ?? null;
  const max = event.price?.max ?? null;

  if (min === null && max === null) {
    // Atlas kadang sudah tahu gratis walau angka harganya nggak dipublikasi.
    if (event.is_free === true) {
      return { kind: 'free', label: 'Gratis', note: event.price_note || 'Tiket tidak dipungut biaya' };
    }
    return { kind: 'unknown', label: 'Cek harga', note: event.price_note || 'Harga diumumkan penyelenggara' };
  }
  if (min === 0 && (max === null || max === 0)) {
    return { kind: 'free', label: 'Gratis', note: 'Tiket tidak dipungut biaya' };
  }
  if (min === 0 && max !== null && max > 0) {
    return { kind: 'free', label: `Gratis - ${idr(max)}`, note: 'Masuk gratis, sebagian acara berbayar' };
  }
  // Harga di bawah Rp 1.000 itu bukan harga tiket, tapi salah baca parser sumber
  // (Meetup "Fee Join = Rp. 80.000" pernah terbaca min/max 5). Tampilkan "Cek harga"
  // dengan catatan asli penyelenggara daripada angka yang bikin pengunjung curiga.
  const angkaAneh = (n: number | null) => n !== null && n > 0 && n < 1000;
  if (angkaAneh(min) || angkaAneh(max)) {
    return { kind: 'unknown', label: 'Cek harga', note: event.price_note || 'Harga diumumkan penyelenggara' };
  }
  if (min !== null && (max === null || max === min)) {
    return { kind: 'paid', label: idr(min), note: `Harga ${idr(min)}` };
  }
  if (min !== null && max !== null) {
    return { kind: 'paid', label: `${idr(min)} - ${idr(max)}`, note: `Harga mulai ${idr(min)}` };
  }
  return { kind: 'paid', label: idr((max ?? min) as number), note: 'Cek link resmi penyelenggara' };
}

export function isFree(event: EventItem): boolean {
  return priceInfo(event).kind === 'free';
}

export function priceLabel(event: EventItem): string {
  return priceInfo(event).label;
}

// P81: hook harga untuk judul halaman detail (FIX 2 brief GSC Atlas, bus #44).
// Tiga halaman berimpresi tinggi tapi CTR ~0 (high-school-fest 559 impresi 0,18%,
// rawamangun 333/0, kickfest 227/1) karena judulnya cuma nama + kota + tanggal, tidak ada
// alasan tambahan untuk diklik. Harga tiketnya SUDAH ada di payload (priceInfo), jadi token
// ini tidak mengarang apa pun dan tidak menambah data baru. Bentuknya sengaja pendek supaya
// masih muat 60 karakter bersama nama + tanggal: "Gratis", "Rp 120rb" (harga tunggal),
// "Rp 120rb+" (rentang: tanda + artinya harga MULAI dari situ). Harga yang belum diumumkan
// tidak diberi token, karena "Cek harga" di judul justru melemahkan.
export function hargaToken(event: EventItem): string {
  const info = priceInfo(event);
  if (info.kind === 'free') return 'Gratis';
  if (info.kind !== 'paid') return '';
  const min = event.price?.min ?? null;
  const max = event.price?.max ?? null;
  const angka = min !== null && min > 0 ? min : max;
  if (!angka || !Number.isFinite(angka) || angka <= 0) return '';
  // Notasi pendek: "Rp 15rb", "Rp 6jt". Harga yang tidak bulat ditulis lengkap
  // ("Rp 1.967.961") supaya tidak ada pembulatan yang menyesatkan.
  const ringkas = (n: number): string => {
    if (n % 1_000_000 === 0) return `Rp ${n / 1_000_000}jt`;
    if (n % 1000 === 0 && n < 1_000_000) return `Rp ${n / 1000}rb`;
    return `Rp ${new Intl.NumberFormat('id-ID', { maximumFractionDigits: 0 }).format(n)}`;
  };
  const rupiah = ringkas(angka);
  const mulai = min !== null && max !== null && max > min;
  return mulai ? `${rupiah}+` : rupiah;
}

// Meta description: banyak event (terutama hasil scraping) deskripsinya kosong atau cuma
// beberapa kata. Kalau dipakai apa adanya, meta description jadi tipis / kembar.
// Jadi kalau kurang dari 70 karakter, disusun dari fakta event yang ada (nggak ngarang).
//
// Potong di batas kata, bukan di tengah kata: dulu `slice(0, 155)` bikin 237 halaman
// berakhir seperti "... info tiket acara ini di Jakar" dan "... tetapi juga media".
// Kalimat penutup juga memakai kota acaranya, bukan selalu Jakarta (52 halaman Bali
// mengaku "info tiket acara ini di Jakarta").
const BATAS_DESC = 155;

function potongKata(teks: string, batas: number = BATAS_DESC): string {
  const rapi = teks.replace(/\s+/g, ' ').trim();
  if (rapi.length <= batas) return rapi;
  const potong = rapi.slice(0, batas);
  const spasi = potong.lastIndexOf(' ');
  let hasil = (spasi > batas * 0.6 ? potong.slice(0, spasi) : potong).replace(/[\s,;:.\-\u2014\u2013]+$/, '');
  if (!/[.!?]$/.test(hasil)) hasil += '.';
  return hasil;
}

// Alamat dari sumber sering mengulang kawasan yang sama:
// "Ballroom Kuningan City, Kuningan, Karet Kuningan, Kuningan, Kota Jakarta Selatan".
// Di layar HP itu jadi tiga baris yang isinya sama. Segmen yang kata-katanya sudah
// tercakup segmen sebelumnya dibuang, sisanya dipotong maksimal empat segmen.
export function rapikanAlamat(alamat?: string | null, maks = 4): string {
  const teks = (alamat || '').trim();
  if (!teks) return '';
  const kata = (v: string) =>
    v
      .toLowerCase()
      .replace(/[^a-z0-9 ]/g, ' ')
      .split(/\s+/)
      .filter((w) => w.length > 2);
  const hasil: string[] = [];
  for (const segmen of teks.split(',').map((x) => x.trim()).filter(Boolean)) {
    const k = kata(segmen);
    const ulang = hasil.some((h) => {
      const hk = kata(h);
      if (!hk.length || !k.length) return false;
      const kecil = k.length <= hk.length ? k : hk;
      const besar = new Set(k.length <= hk.length ? hk : k);
      return kecil.every((w) => besar.has(w));
    });
    if (!ulang) hasil.push(segmen);
    if (hasil.length >= maks) break;
  }
  return hasil.join(', ');
}

export function metaDescription(event: EventItem): string {
  const deskripsi = (event.description || '').trim();
  const kapan = formatFullDate(event.start_datetime);
  const lokasi = event.venue?.name ? `${event.venue.name}, ${event.city}` : event.city;
  const harga = priceInfo(event).label;

  // Cuplikan di bawah ~120 karakter bikin Google motong kalimat di tengah.
  // Kalau deskripsi sumbernya pendek, tempel fakta yang sudah ada di data.
  if (deskripsi.length >= 70) {
    const dasar = potongKata(deskripsi);
    if (dasar.length >= 120) return dasar;
    return potongKata(`${deskripsi} ${kapan}, ${lokasi}. ${harga}.`);
  }

  const kotaLabel = isJakartaCity(event.city) ? 'Jakarta' : event.city;
  const dibikin = `${event.title} di ${lokasi}. ${kapan}. ${harga}. Jadwal, lokasi, dan info tiket acara ini di ${kotaLabel}.`;
  const gabung = deskripsi ? `${deskripsi} ${dibikin}` : dibikin;
  return potongKata(gabung);
}

// P70: halaman arsip memakai deskripsi MENTAH dari sumber, sedangkan halaman mendatang
// dengan sumber promo yang sama sudah dapat kalimat pembeda P35. Hasilnya meta description
// arsip identik dengan halaman mendatang yang masih hidup (2 grup tersisa setelah data
// 22:03: Let it Flow Soundbath 25 Nov vs 30 Des, Floating Sound Healing Uluwatu 25 vs 26
// Nov). Halaman arsip sekarang dibuka dengan statusnya sendiri, jadi tidak mungkin lagi
// kembar dengan halaman mana pun, dan preview WhatsApp/pencarian langsung jujur bahwa
// acaranya sudah lewat. Halaman ini noindex, jadi ini soal kejujuran preview, bukan SEO.
export function metaDescriptionArsip(event: EventItem, hilang = false): string {
  // Kata pembukanya mengikuti apa yang benar-benar terjadi: acara yang tanggalnya lewat
  // ("sudah lewat", sama dengan catatan di badan halaman) beda dengan acara yang hilang
  // dari katalog Atlas sebelum harinya ("tidak ada di katalog").
  const status = isPast(event) || !hilang ? 'Acara ini sudah lewat.' : 'Acara ini sudah tidak ada di katalog kami.';
  return potongKata(`${status} ${metaDescription(event)}`);
}

// Acara tanpa jam: sumber cuma mengirim tanggal, jadi start dan end sama-sama 00:00 di
// hari yang sama. Dulu acara seperti ini dianggap lewat begitu tengah malam terlewati.
// Build jalan dini hari, jadi 5 dari 18 acara Jakarta "hari ini" hilang dari
// /jakarta/hari-ini/, halaman detailnya menulis "Sudah lewat" dan menyembunyikan tombol
// tiket padahal acaranya baru mulai pagi (contoh: HOTK Year End Celebration 5 Des, jam
// 10.00 WIB menurut deskripsi sumbernya). Sekarang acara tanpa jam berlaku sampai 24 jam
// setelah tanggalnya, bukan sampai 00.00.
export function tanpaJam(event: EventItem): boolean {
  const s = event.start_datetime || '';
  return s.length >= 16 && s.slice(11, 16) === '00:00';
}

export function isPast(event: EventItem, now: Date = new Date()): boolean {
  const iso = event.end_datetime || event.start_datetime;
  const end = new Date(iso);
  if (isNaN(end.getTime())) return false;
  // Tanggal tanpa jam (00.00) baru boleh disebut lewat sehari setelah tanggalnya,
  // supaya acara pagi/siang tidak hilang dari daftar "hari ini" saat build dini hari.
  if (tanpaJam(event) && iso.slice(11, 16) === '00:00') {
    return now.getTime() - end.getTime() > 24 * 3600000;
  }
  return end.getTime() < now.getTime();
}

// ---------- Format tanggal (id-ID, zona kota acara) ----------
const TZ = 'Asia/Jakarta';

// Atlas menyimpan instan yang benar (semua baris berakhiran +07:00), bukan jam dinding
// setempat. Acara di WITA/WIT jadi tampil satu sampai dua jam lebih awal kalau dipaksa
// Asia/Jakarta: Secret Comedy Night Bali berjudul "7.30PM" keluar "18.30 WIB", padahal
// jam setempat 19.30 WITA. Sekarang jam dihitung di zona kota acara dan labelnya ikut.
// Daftar sengaja eksplisit: kota yang tidak dikenal jatuh ke WIB, jadi tidak ada kota
// yang tiba-tiba bergeser jamnya karena tebakan.
const KOTA_WIT = new Set([
  'ternate', 'ambon', 'jayapura', 'sorong', 'manokwari', 'timika', 'merauke', 'tual', 'sofifi', 'labuha',
]);
const KOTA_WITA = new Set([
  'bali', 'denpasar', 'badung', 'ubud', 'seminyak', 'canggu', 'kuta', 'jimbaran', 'sanur', 'nusa dua',
  'gianyar', 'tabanan', 'mataram', 'lombok', 'kupang', 'makassar', 'manado', 'palu', 'kendari',
  'gorontalo', 'mamuju', 'samarinda', 'balikpapan', 'banjarmasin', 'berau', 'tarakan', 'bontang',
  'palopo', 'parepare', 'bitung', 'tomohon',
]);

export function zonaKota(city?: string | null): { tz: string; label: string } {
  const c = String(city || '').trim().toLowerCase();
  if (KOTA_WIT.has(c)) return { tz: 'Asia/Jayapura', label: 'WIT' };
  if (KOTA_WITA.has(c)) return { tz: 'Asia/Makassar', label: 'WITA' };
  return { tz: TZ, label: 'WIB' };
}

// Timestamp JSON-LD harus ISO 8601 penuh: tanggal + "T" + zona. Backend mengirim dua
// bentuk longgar, "2026-11-22 03:03:10" (spasi, tanpa zona) dan "2026-11-23T10:09:00"
// (T, tanpa zona). Keduanya ditulis UTC oleh Atlas, jadi zona yang hilang diisi "Z";
// nilai yang sudah punya zona dibiarkan apa adanya.
export function isoTimestamp(nilai?: string | null): string {
  const teks = String(nilai || '').trim();
  if (!teks) return '';
  const iso = teks.replace(' ', 'T');
  if (/[zZ]$/.test(iso) || /[+-]\d{2}:?\d{2}$/.test(iso)) return iso;
  return `${iso}Z`;
}

export function formatDayNum(iso: string, tz: string = TZ): string {
  return new Date(iso).toLocaleString('id-ID', { day: '2-digit', timeZone: tz });
}

export function formatMonthShort(iso: string, tz: string = TZ): string {
  return new Date(iso).toLocaleString('id-ID', { month: 'short', timeZone: tz }).replace('.', '');
}

export function formatDayName(iso: string, tz: string = TZ): string {
  return new Date(iso).toLocaleString('id-ID', { weekday: 'long', timeZone: tz });
}

// Tanggal tanpa nama hari, buat dipasangkan dengan formatDayName() di satu baris.
// formatFullDate() sudah memuat nama hari, jadi memakai keduanya bikin "Sabtu, Sabtu, 21 ...".
export function formatDate(iso: string, tz: string = TZ): string {
  return new Date(iso).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: tz,
  });
}

export function formatFullDate(iso: string, tz: string = TZ): string {
  return new Date(iso).toLocaleDateString('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: tz,
  });
}

export function formatTime(iso: string, tz: string = TZ): string {
  const d = new Date(iso);
  // 10.59 dipakai sumber sebagai penanda "jam belum diumumkan" — jangan tampilkan jam palsu.
  const bagian = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: tz }).format(d);
  if (bagian === '10:59') return '';
  return d.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', timeZone: tz });
}

// P48 (23 Nov 2026): sebagian sumber (Megatix) menyimpan MASA BERLAKU tiket/promo di
// end_datetime, bukan durasi acara. Akibatnya 215 halaman menulis "Sabtu, 21 November
// 2026 - 16 November 2027" dan JSON-LD mengirim endDate 8-12 bulan ke Google.
// Ambang 7 hari diambil dari sebaran dist saat item ini dikerjakan (931 halaman punya
// endDate): <=1 hari 697, 1-7 hari 62 (expo 3 hari, retret/training 5-7 hari), >7 hari
// 215 yang semuanya jendela berlaku (spa pass, club night mingguan, babysitting
// sebulan-tahunan). Jadi expo/festival multi-hari tetap tampil sebagai rentang.
export const HARI_RENTANG_WAJAR = 7;
export const JAM_SESI_TUNGGAL = 3;

export interface RentangAcara {
  jendela: boolean; // true = end_datetime itu masa berlaku, bukan durasi acara
  selesai: string; // akhir yang dipakai untuk tampilan/JSON-LD (jendela: mulai + 3 jam)
  berlakuSampai: string; // ISO akhir masa berlaku kalau jendela, '' kalau bukan
}

export function rentangAcara(startIso: string, endIso?: string | null, paksa = false): RentangAcara {
  const a = new Date(startIso).getTime();
  const b = endIso ? new Date(endIso).getTime() : NaN;
  if (isNaN(a) || isNaN(b) || b <= a) return { jendela: false, selesai: '', berlakuSampai: '' };
  // paksa = acara yang rentangnya memang berhari-hari (sirkus 19 Des-3 Jan). Tanpa ini
  // heuristik "lebih dari 7 hari itu masa berlaku tiket" memotong JSON-LD jadi satu sesi.
  if (!paksa && (b - a) / 3600000 > HARI_RENTANG_WAJAR * 24) {
    return {
      jendela: true,
      selesai: new Date(a + JAM_SESI_TUNGGAL * 3600000).toISOString(),
      berlakuSampai: new Date(b).toISOString(),
    };
  }
  return { jendela: false, selesai: new Date(b).toISOString(), berlakuSampai: '' };
}

// P69: sumber (Loket/Megatix) kadang mengirim end_datetime PERSIS sama dengan start_datetime
// (84 acara pada 25 Nov 2026). rentangAcara() mengembalikan selesai '' untuk itu, dan JSON-LD
// dulu mengirim endDate == startDate, yaitu acara berdurasi 0 menit di mata Google. Fungsi ini
// jadi satu-satunya tempat "akhir sesi masuk akal": akhir sumber kalau memang lebih lambat,
// selain itu durasi standar yang sama dengan /kalender.ics (3 jam).
export function akhirSesi(startIso: string, endIso?: string | null): string {
  const a = new Date(startIso).getTime();
  const b = endIso ? new Date(endIso).getTime() : NaN;
  if (isNaN(a)) return startIso;
  if (!isNaN(b) && b > a) return new Date(b).toISOString();
  return new Date(a + JAM_SESI_TUNGGAL * 3600000).toISOString();
}

// Satu-satunya tempat kalimat "Berlaku sampai ..." dibentuk, dipakai halaman detail,
// kartu, share WhatsApp, dan /kalender.ics supaya tidak ada dua definisi.
export function berlakuLabel(r: RentangAcara, tz: string = TZ): string {
  return r.jendela && r.berlakuSampai ? `Berlaku sampai ${formatDate(r.berlakuSampai, tz)}` : '';
}

export function formatDateShort(iso: string, tz: string = TZ): string {
  return new Date(iso).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: tz,
  });
}

// Buat event multi-hari (mis. Jakarta Fair 11 Jun - 12 Jul).
export function dateRangeLabel(startIso: string, endIso: string, tz: string = TZ): string {
  const s = new Date(startIso);
  const e = new Date(endIso || startIso);
  if (isNaN(e.getTime())) return formatFullDate(startIso, tz);
  const parts = (d: Date) => ({
    day: d.toLocaleString('id-ID', { day: 'numeric', timeZone: tz }),
    month: d.toLocaleString('id-ID', { month: 'long', timeZone: tz }),
    year: d.toLocaleString('id-ID', { year: 'numeric', timeZone: tz }),
    full: d.toLocaleDateString('id-ID', { timeZone: tz }),
  });
  const a = parts(s);
  const b = parts(e);
  if (a.full === b.full) return formatFullDate(startIso, tz);
  if (a.month === b.month && a.year === b.year) return `${a.day} - ${b.day} ${b.month} ${b.year}`;
  if (a.year === b.year) return `${a.day} ${a.month} - ${b.day} ${b.month} ${b.year}`;
  return `${a.day} ${a.month} ${a.year} - ${b.day} ${b.month} ${b.year}`;
}

// Acara hasil siteimport sering datang dengan `url` yang menunjuk balik ke halaman
// adaacara.id sendiri, bukan ke kanal tiket. Tombol "Cek tiket & harga di adaacara.id"
// yang membuka halaman yang sama bikin pengunjung mentok tanpa jalan keluar, jadi
// tautan seperti itu dianggap tidak ada. Dipakai di halaman acara dan feed kalender.
export function urlTiket(e: { url?: string } | null | undefined): string {
  const u = String(e?.url || '').trim();
  if (!u) return '';
  try {
    const h = new URL(u).hostname.replace(/^www\./i, '').toLowerCase();
    if (h === 'adaacara.id') return '';
    return u;
  } catch {
    return '';
  }
}
