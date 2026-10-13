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

export interface EventItem {
  id: string;
  slug: string;
  title: string;
  description: string;
  url: string;
  image: string;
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
function cleanText(value: unknown): string {
  if (typeof value !== 'string') return '';
  return value
    .replace(/\s*[\u2014\u2013]\s*/g, ' - ')
    .replace(/\s+/g, ' ')
    .trim();
}

function toIso(value: unknown): string {
  const s = typeof value === 'string' ? value.trim() : '';
  if (!s) return '';
  const d = new Date(s);
  return isNaN(d.getTime()) ? '' : s;
}

function normalise(raw: any): EventItem | null {
  const slug = cleanText(raw?.slug);
  const start = toIso(raw?.start_datetime);
  if (!slug || !start) return null;
  // Atlas: jangan render event yang title/venue-nya kosong
  if (!raw?.title || !raw?.venue?.name) return null;

  return {
    id: cleanText(raw?.id) || slug,
    slug,
    title: cleanText(raw?.title) || slug,
    description: cleanText(raw?.description),
    url: typeof raw?.url === 'string' ? raw.url.trim() : '',
    image: typeof raw?.image === 'string' ? raw.image.trim() : '',
    start_datetime: start,
    end_datetime: toIso(raw?.end_datetime) || start,
    city: cleanText(raw?.city) || 'Jakarta',
    venue: {
      name: cleanText(raw?.venue?.name) || 'Lokasi belum diumumkan',
      address: cleanText(raw?.venue?.address),
      lat: typeof raw?.venue?.lat === 'number' ? raw.venue.lat : null,
      lng: typeof raw?.venue?.lng === 'number' ? raw.venue.lng : null,
    },
    category: Array.isArray(raw?.category) ? raw.category.map(cleanText).filter(Boolean) : [],
    tags: Array.isArray(raw?.tags) ? raw.tags.map(cleanText).filter(Boolean) : [],
    organizer: cleanText(raw?.organizer),
    price: {
      min: typeof raw?.price?.min === 'number' ? raw.price.min : null,
      max: typeof raw?.price?.max === 'number' ? raw.price.max : null,
      currency: cleanText(raw?.price?.currency) || 'IDR',
    },
    source: cleanText(raw?.source),
    updated_at: cleanText(raw?.updated_at),
  };
}

let pending: Promise<EventItem[]> | null = null;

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
async function load(): Promise<EventItem[]> {
  try {
    const kumpulan: any[] = [];
    let cursor: string | undefined = undefined;
    let hasMore = true;
    let halaman = 0;
    while (hasMore && halaman < 25) {
      halaman += 1;
      const body: any = await ambilHalaman(cursor);
      const raw: any[] = Array.isArray(body?.data) ? body.data : [];
      const baru = raw.filter((e: any) => e && typeof e.id === 'string' && !kumpulan.some((k) => k && k.id === e.id));
      kumpulan.push(...baru);
      hasMore = Boolean(body?.has_more) && Boolean(body?.next_cursor);
      cursor = body?.next_cursor ?? undefined;
      if (hasMore && baru.length === 0) break;
    }
    const events = kumpulan.map(normalise).filter((e: EventItem | null): e is EventItem => e !== null);
    console.log(`[events] ${events.length} event dari ${API_URL} (${halaman} halaman)`);
    return events;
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

export function sortByDate(events: EventItem[]): EventItem[] {
  return [...events].sort((a, b) => a.start_datetime.localeCompare(b.start_datetime));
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

export function eventsInCategory(events: EventItem[], slug: string): EventItem[] {
  return events.filter((e) => e.category.some((c) => slugifyCategory(c) === slug));
}

const CATEGORY_EMOJI: Record<string, string> = {
  konser: '🎵',
  musik: '🎶',
  festival: '🎪',
  pameran: '🖼️',
  workshop: '🛠️',
  komunitas: '🤝',
  kuliner: '🍜',
  olahraga: '🏃',
  teater: '🎭',
  budaya: '🎨',
  belanja: '🛍️',
  hiburan: '🎡',
  keluarga: '👨‍👩‍👧',
  lifestyle: '✨',
  teknologi: '💻',
  pendidikan: '📚',
};

export function categoryEmoji(slug: string): string {
  return CATEGORY_EMOJI[slug] || '🎪';
}

// Kategori dari backend disimpan huruf kecil ("festival"). Buat tampilan, kita rapikan jadi "Festival".
export function categoryLabel(raw: string): string {
  return (raw || '')
    .trim()
    .split(/\s+/)
    .map((w) => (w ? w.charAt(0).toUpperCase() + w.slice(1) : w))
    .join(' ');
}

// Daftar kategori diambil dari data backend, bukan daftar hardcode.
export function categoriesOf(events: EventItem[]): CategoryMeta[] {
  const map = new Map<string, CategoryMeta>();
  for (const e of events) {
    for (const raw of e.category) {
      const slug = slugifyCategory(raw);
      if (!slug) continue;
      const found = map.get(slug);
      if (found) found.count += 1;
      else map.set(slug, { slug, label: categoryLabel(raw), emoji: categoryEmoji(slug), count: 1 });
    }
  }
  return [...map.values()].sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));
}

export function monthsOf(events: EventItem[]): string[] {
  return [...new Set(events.map((e) => monthKey(e.start_datetime)))].filter(Boolean).sort();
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
    return { kind: 'unknown', label: 'Cek harga', note: 'Harga diumumkan penyelenggara' };
  }
  if (min === 0 && (max === null || max === 0)) {
    return { kind: 'free', label: 'Gratis', note: 'Tiket tidak dipungut biaya' };
  }
  if (min === 0 && max !== null && max > 0) {
    return { kind: 'free', label: `Gratis - ${idr(max)}`, note: 'Masuk gratis, sebagian acara berbayar' };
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

// Meta description: banyak event (terutama hasil scraping) deskripsinya kosong atau cuma
// beberapa kata. Kalau dipakai apa adanya, meta description jadi tipis / kembar.
// Jadi kalau kurang dari 70 karakter, disusun dari fakta event yang ada (nggak ngarang).
export function metaDescription(event: EventItem): string {
  const deskripsi = (event.description || '').trim();
  if (deskripsi.length >= 70) return deskripsi.slice(0, 155);

  const kapan = formatFullDate(event.start_datetime);
  const lokasi = event.venue?.name ? `${event.venue.name}, ${event.city}` : event.city;
  const harga = priceInfo(event).label;
  const dibikin = `${event.title} di ${lokasi}. ${kapan}. ${harga}. Jadwal, lokasi, dan info tiket acara ini di Jakarta.`;
  const gabung = deskripsi ? `${deskripsi} ${dibikin}` : dibikin;
  return gabung.slice(0, 155);
}

export function isPast(event: EventItem, now: Date = new Date()): boolean {
  const end = new Date(event.end_datetime || event.start_datetime);
  return !isNaN(end.getTime()) && end.getTime() < now.getTime();
}

// ---------- Format tanggal (id-ID, WIB) ----------
const TZ = 'Asia/Jakarta';

export function formatDayNum(iso: string): string {
  return new Date(iso).toLocaleString('id-ID', { day: '2-digit', timeZone: TZ });
}

export function formatMonthShort(iso: string): string {
  return new Date(iso).toLocaleString('id-ID', { month: 'short', timeZone: TZ }).replace('.', '');
}

export function formatDayName(iso: string): string {
  return new Date(iso).toLocaleString('id-ID', { weekday: 'long', timeZone: TZ });
}

export function formatFullDate(iso: string): string {
  return new Date(iso).toLocaleDateString('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: TZ,
  });
}

export function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', timeZone: TZ });
}

// Buat event multi-hari (mis. Jakarta Fair 11 Jun - 12 Jul).
export function dateRangeLabel(startIso: string, endIso: string): string {
  const s = new Date(startIso);
  const e = new Date(endIso || startIso);
  if (isNaN(e.getTime())) return formatFullDate(startIso);
  const parts = (d: Date) => ({
    day: d.toLocaleString('id-ID', { day: 'numeric', timeZone: TZ }),
    month: d.toLocaleString('id-ID', { month: 'long', timeZone: TZ }),
    year: d.toLocaleString('id-ID', { year: 'numeric', timeZone: TZ }),
    full: d.toLocaleDateString('id-ID', { timeZone: TZ }),
  });
  const a = parts(s);
  const b = parts(e);
  if (a.full === b.full) return formatFullDate(startIso);
  if (a.month === b.month && a.year === b.year) return `${a.day} - ${b.day} ${b.month} ${b.year}`;
  if (a.year === b.year) return `${a.day} ${a.month} - ${b.day} ${b.month} ${b.year}`;
  return `${a.day} ${a.month} ${a.year} - ${b.day} ${b.month} ${b.year}`;
}
