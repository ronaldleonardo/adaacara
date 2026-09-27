// Mock events — kontrak API /v1/events (sama persis dengan yang disepakati Atlas):
// {data, next_cursor, has_more, generated_at}
// Fields: id, slug, title, description, url, image, start_datetime (ISO +07:00),
//         end_datetime, city, venue{name,address,lat,lng}, category[], tags[],
//         organizer, price{min,max,currency}, source, updated_at
// Semua jam WIB (+07:00). Dipakai sampai API Atlas live.

export const CATEGORIES = [
  { slug: 'konser', label: 'Konser', emoji: '🎵' },
  { slug: 'pameran', label: 'Pameran', emoji: '🖼️' },
  { slug: 'workshop', label: 'Workshop', emoji: '🛠️' },
  { slug: 'komunitas', label: 'Komunitas', emoji: '🤝' },
  { slug: 'kuliner', label: 'Kuliner', emoji: '🍜' },
  { slug: 'olahraga', label: 'Olahraga', emoji: '🏃' },
  { slug: 'teater', label: 'Teater', emoji: '🎭' },
];

export const CATEGORY_SLUGS = CATEGORIES.map((c) => c.slug);

export const MOCK_EVENTS = [
  {
    id: 'evt-001',
    slug: 'konser-jiwa-raya-malam',
    title: 'Konser Jiwa Raya: Malam Nusantara',
    description:
      'Konser musik nusantara dengan orkestra live di Istora Senayan. 20 musisi, 14 lagu daerah diaransemen ulang, satu malam yang menghubungkan generasi.',
    url: 'https://adaacara.id/e/konser-jiwa-raya-malam',
    image: '',
    start_datetime: '2026-10-03T19:00:00+07:00',
    end_datetime: '2026-10-03T22:30:00+07:00',
    city: 'Jakarta',
    venue: { name: 'Istora Senayan', address: 'Jl. Pintu Satu Senayan, Gelora, Tanah Abang', lat: -6.2214, lng: 106.7992 },
    category: ['konser'],
    tags: ['musik', 'orkestra', 'nusantara'],
    organizer: 'Jiwa Raya Production',
    price: { min: 150000, max: 750000, currency: 'IDR' },
    source: 'mock',
    updated_at: '2026-09-27T09:00:00+07:00',
  },
  {
    id: 'evt-002',
    slug: 'pameran-warna-warni-nusantara',
    title: 'Pameran Warna-Warni Nusantara',
    description:
      'Pameran kain dan wastra dari 12 provinsi di Galeri Nasional. Koleksi langka, instalasi batik raksasa, dan cerita dari para perajin langsung.',
    url: 'https://adaacara.id/e/pameran-warna-warni-nusantara',
    image: '',
    start_datetime: '2026-10-05T10:00:00+07:00',
    end_datetime: '2026-10-05T18:00:00+07:00',
    city: 'Jakarta',
    venue: { name: 'Galeri Nasional Indonesia', address: 'Jl. Medan Merdeka Timur No.14, Gambir', lat: -6.1772, lng: 106.8331 },
    category: ['pameran'],
    tags: ['wastra', 'batik', 'seni'],
    organizer: 'Galeri Nasional',
    price: { min: 0, max: 0, currency: 'IDR' },
    source: 'mock',
    updated_at: '2026-09-27T09:00:00+07:00',
  },
  {
    id: 'evt-003',
    slug: 'workshop-kopi-menyeduh-sendiri',
    title: 'Workshop Kopi: Menyeduh Sendiri di Rumah',
    description:
      'Barista dari Kopi Nusantara mengajarkan V60 dan french press dari nol. Termasuk 250gr biji kopi lokal untuk dibawa pulang. Kuota 20 orang.',
    url: 'https://adaacara.id/e/workshop-kopi-menyeduh-sendiri',
    image: '',
    start_datetime: '2026-10-04T09:30:00+07:00',
    end_datetime: '2026-10-04T12:00:00+07:00',
    city: 'Jakarta',
    venue: { name: 'Kopi Nusantara Kemang', address: 'Jl. Kemang Raya No.8, Mampang Prapatan', lat: -6.2609, lng: 106.8109 },
    category: ['workshop', 'kuliner'],
    tags: ['kopi', 'barista', 'hands-on'],
    organizer: 'Kopi Nusantara',
    price: { min: 250000, max: 250000, currency: 'IDR' },
    source: 'mock',
    updated_at: '2026-09-27T09:00:00+07:00',
  },
  {
    id: 'evt-004',
    slug: 'festival-kuliner-pik-2-malam',
    title: 'Festival Kuliner PIK 2: Malam Rasa Nusantara',
    description:
      '50+ gerai makanan dari seluruh Indonesia di kawasan PIK 2. Live cooking demo, pasar malam, dan area bermain anak. Gratis masuk.',
    url: 'https://adaacara.id/e/festival-kuliner-pik-2-malam',
    image: '',
    start_datetime: '2026-10-10T16:00:00+07:00',
    end_datetime: '2026-10-10T22:00:00+07:00',
    city: 'Jakarta',
    venue: { name: 'PIK 2 Festival Ground', address: 'Jl. Pantai Indah Kapuk 2, Kosambi', lat: -6.1013, lng: 106.7158 },
    category: ['kuliner'],
    tags: ['makanan', 'festival', 'keluarga'],
    organizer: 'PIK 2 Events',
    price: { min: 0, max: 0, currency: 'IDR' },
    source: 'mock',
    updated_at: '2026-09-27T09:00:00+07:00',
  },
  {
    id: 'evt-005',
    slug: 'lari-pagi-senayan-10k',
    title: 'Lari Pagi Senayan 10K: Fun Run Komunitas',
    description:
      'Fun run 10K mengelilingi kawasan GBK. Untuk semua level. Dapat jersey dan konsumsi. Start dan finish di Plaza Timur GBK.',
    url: 'https://adaacara.id/e/lari-pagi-senayan-10k',
    image: '',
    start_datetime: '2026-10-11T06:00:00+07:00',
    end_datetime: '2026-10-11T09:00:00+07:00',
    city: 'Jakarta',
    venue: { name: 'Plaza Timur GBK', address: 'Gelora Bung Karno, Tanah Abang', lat: -6.2186, lng: 106.8025 },
    category: ['olahraga', 'komunitas'],
    tags: ['lari', 'fun run', 'sehat'],
    organizer: 'Komunitas Lari Jakarta',
    price: { min: 100000, max: 100000, currency: 'IDR' },
    source: 'mock',
    updated_at: '2026-09-27T09:00:00+07:00',
  },
  {
    id: 'evt-006',
    slug: 'teater-dongeng-kota-tua',
    title: 'Teater: Dongeng Kota Tua',
    description:
      'Pertunjukan teater interaktif berlokasi di kawasan Kota Tua. Cerita sejarah Jakarta lewat lakon dan musik jalanan. Durasi 90 menit.',
    url: 'https://adaacara.id/e/teater-dongeng-kota-tua',
    image: '',
    start_datetime: '2026-10-17T19:30:00+07:00',
    end_datetime: '2026-10-17T21:00:00+07:00',
    city: 'Jakarta',
    venue: { name: 'Gedung Kesenian Jakarta', address: 'Jl. Gedung Kesenian No.1, Pasar Baru', lat: -6.1673, lng: 106.8339 },
    category: ['teater'],
    tags: ['teater', 'sejarah', 'kolaborasi'],
    organizer: 'Sanggar Kota Tua',
    price: { min: 75000, max: 200000, currency: 'IDR' },
    source: 'mock',
    updated_at: '2026-09-27T09:00:00+07:00',
  },
  {
    id: 'evt-007',
    slug: 'komunitas-bersih-sungai-ciliwung',
    title: 'Aksi Komunitas: Bersih-Bersih Sungai Ciliwung',
    description:
      'Gotong royong membersihkan bantaran Ciliwung segmen Srengseng. Sarung tangan dan kantong sampah disediakan. Bawa botol minum sendiri. Gratis.',
    url: 'https://adaacara.id/e/komunitas-bersih-sungai-ciliwung',
    image: '',
    start_datetime: '2026-10-18T07:00:00+07:00',
    end_datetime: '2026-10-18T11:00:00+07:00',
    city: 'Jakarta',
    venue: { name: 'Bantaran Ciliwung Srengseng', address: 'Srengseng Sawah, Jagakarsa', lat: -6.3277, lng: 106.8329 },
    category: ['komunitas'],
    tags: ['lingkungan', 'aksi', 'gratis'],
    organizer: 'Ciliwung Bersih',
    price: { min: 0, max: 0, currency: 'IDR' },
    source: 'mock',
    updated_at: '2026-09-27T09:00:00+07:00',
  },
  {
    id: 'evt-008',
    slug: 'konser-akustik-film-klasik',
    title: 'Konser Akustik: Soundtrack Film Klasik',
    description:
      'Malam akustik membawakan soundtrack film-film klasik dunia dengan aransemen gitar dan string quartet. Suasana intim di Taman Ismail Marzuki.',
    url: 'https://adaacara.id/e/konser-akustik-film-klasik',
    image: '',
    start_datetime: '2026-10-24T20:00:00+07:00',
    end_datetime: '2026-10-24T22:00:00+07:00',
    city: 'Jakarta',
    venue: { name: 'Gedung Karya TIM', address: 'Jl. Cikini Raya No.73, Menteng', lat: -6.1939, lng: 106.8431 },
    category: ['konser'],
    tags: ['akustik', 'soundtrack', 'string'],
    organizer: 'Malam Klasik',
    price: { min: 125000, max: 300000, currency: 'IDR' },
    source: 'mock',
    updated_at: '2026-09-27T09:00:00+07:00',
  },
  {
    id: 'evt-009',
    slug: 'pameran-fotografi-jakarta-kini',
    title: 'Pameran Fotografi: Jakarta Kini',
    description:
      '50 foto jurnalistik tentang wajah Jakarta hari ini, dari sudut kamera 25 fotografer muda. Disusul diskusi dengan fotografer pada hari pembukaan.',
    url: 'https://adaacara.id/e/pameran-fotografi-jakarta-kini',
    image: '',
    start_datetime: '2026-10-25T10:00:00+07:00',
    end_datetime: '2026-10-25T19:00:00+07:00',
    city: 'Jakarta',
    venue: { name: 'Ruang Gerilya', address: 'Jl. Tirtayasa No.26, Melawai', lat: -6.2504, lng: 106.8029 },
    category: ['pameran'],
    tags: ['foto', 'jurnalistik', 'diskusi'],
    organizer: 'Kolektif Foto Jakarta',
    price: { min: 0, max: 25000, currency: 'IDR' },
    source: 'mock',
    updated_at: '2026-09-27T09:00:00+07:00',
  },
  {
    id: 'evt-010',
    slug: 'workshop-menulis-cerpen-malam',
    title: 'Workshop Menulis Cerpen: Temukan Suaramu',
    description:
      'Workshop menulis cerpen 3 jam dengan penulis novel laris. Latihan langsung, umpan balik kecil, dan kuis. Kuota 15 orang.',
    url: 'https://adaacara.id/e/workshop-menulis-cerpen-malam',
    image: '',
    start_datetime: '2026-10-31T13:00:00+07:00',
    end_datetime: '2026-10-31T16:00:00+07:00',
    city: 'Jakarta',
    venue: { name: 'Perpustakaan Jakarta', address: 'Jl. Cikini Raya No.73, Menteng', lat: -6.1939, lng: 106.8431 },
    category: ['workshop'],
    tags: ['menulis', 'cerpen', 'kreatif'],
    organizer: 'Rumah Tulis',
    price: { min: 175000, max: 175000, currency: 'IDR' },
    source: 'mock',
    updated_at: '2026-09-27T09:00:00+07:00',
  },
  {
    id: 'evt-011',
    slug: 'konser-marching-band-gbk',
    title: 'Pekan Marching Band GBK: Grand Final',
    description:
      'Grand final pekan marching band se-Jabodetabek di Stadion Utama GBK. 12 finalis, kembang api, dan penonton tribun terbuka. Pintu masuk bebas.',
    url: 'https://adaacara.id/e/konser-marching-band-gbk',
    image: '',
    start_datetime: '2026-11-01T15:00:00+07:00',
    end_datetime: '2026-11-01T21:00:00+07:00',
    city: 'Jakarta',
    venue: { name: 'Stadion Utama GBK', address: 'Gelora Bung Karno, Tanah Abang', lat: -6.2186, lng: 106.8025 },
    category: ['konser', 'olahraga'],
    tags: ['marching band', 'kompetisi', 'keluarga'],
    organizer: 'Jabodetabek Band Association',
    price: { min: 0, max: 0, currency: 'IDR' },
    source: 'mock',
    updated_at: '2026-09-27T09:00:00+07:00',
  },
  {
    id: 'evt-012',
    slug: 'pameran-urban-sketching-jakarta',
    title: 'Urban Sketching: Jakarta dalam Garis Pensil',
    description:
      'Pameran sketsa urban 30 seniman tentang sudut-sudut Jakarta: pasar, gang, stasiun, dan kafe. Ada demo live sketching sore hari.',
    url: 'https://adaacara.id/e/pameran-urban-sketching-jakarta',
    image: '',
    start_datetime: '2026-11-07T10:00:00+07:00',
    end_datetime: '2026-11-07T17:00:00+07:00',
    city: 'Jakarta',
    venue: { name: 'Museum Bank Indonesia', address: 'Jl. Pintu Besar Utara No.3, Kota Tua', lat: -6.1381, lng: 106.8122 },
    category: ['pameran', 'workshop'],
    tags: ['sketsa', 'urban', 'demo'],
    organizer: 'Sketsa Jakarta',
    price: { min: 0, max: 0, currency: 'IDR' },
    source: 'mock',
    updated_at: '2026-09-27T09:00:00+07:00',
  },
];

// Helper: grouping & formatting
export function bySlug(list, slug) {
  return list.find((e) => e.slug === slug);
}

export function formatDayNum(iso) {
  return new Date(iso).getDate().toString().padStart(2, '0');
}

export function formatMonthShort(iso) {
  return new Date(iso).toLocaleString('id-ID', { month: 'short', timeZone: 'Asia/Jakarta' }).replace('.', '');
}

export function formatDayName(iso) {
  return new Date(iso).toLocaleString('id-ID', { weekday: 'long', timeZone: 'Asia/Jakarta' });
}

export function formatFullDate(iso) {
  return new Date(iso).toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Jakarta' });
}

export function formatTime(iso) {
  return new Date(iso).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Jakarta' });
}

export function monthKey(iso) {
  // "2026-10"
  return iso.slice(0, 7);
}

export function eventsInMonth(events, key) {
  return events.filter((e) => monthKey(e.start_datetime) === key);
}

export function eventsInCategory(events, slug) {
  return events.filter((e) => e.category.includes(slug));
}

export function priceLabel(e) {
  if (!e.price || e.price.max === 0) return 'Gratis';
  if (e.price.min === e.price.max) {
    return new Intl.NumberFormat('id-ID', { style: 'currency', currency: e.price.currency, maximumFractionDigits: 0 }).format(e.price.max);
  }
  const min = new Intl.NumberFormat('id-ID', { style: 'currency', currency: e.price.currency, maximumFractionDigits: 0 }).format(e.price.min);
  const max = new Intl.NumberFormat('id-ID', { style: 'currency', currency: e.price.currency, maximumFractionDigits: 0 }).format(e.price.max);
  return `${min} - ${max}`;
}