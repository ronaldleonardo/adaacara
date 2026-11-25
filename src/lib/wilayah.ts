// P63: hub kota tipis (1-2 acara: Blora, Berau, Ternate, Sidoarjo, ...) berakhir buntu.
// Setelah satu-dua kartu, satu-satunya jalan keluar adalah tautan "Lagi di Jakarta?".
// Pengunjung dari kota itu tidak punya jalan ke acara lain yang masih terjangkau.
//
// Backend Atlas belum mengirim venue.lat/lng (P10: 0 dari 134 event), jadi jarak
// kilometer tidak bisa dihitung dari data. Provinsi dipakai sebagai gantinya, dan
// bloknya diberi nama provinsi itu ("Acara lain di Jawa Timur"), bukan klaim
// "kota terdekat" yang tidak bisa dibuktikan. Tabel ini data geografis statis,
// bukan kurasi editorial: tidak ada acara yang dibuang atau ditambahkan karenanya.
export interface Provinsi {
  id: string;
  nama: string;
}

const KOTA_PROVINSI: Record<string, string> = {
  // DKI Jakarta
  jakarta: 'dki-jakarta',
  // Jawa Barat
  bandung: 'jawa-barat',
  bogor: 'jawa-barat',
  bekasi: 'jawa-barat',
  depok: 'jawa-barat',
  sukabumi: 'jawa-barat',
  karawang: 'jawa-barat',
  cimahi: 'jawa-barat',
  tasikmalaya: 'jawa-barat',
  // Banten
  tangerang: 'banten',
  'tangerang-selatan': 'banten',
  serang: 'banten',
  cilegon: 'banten',
  // Jawa Tengah
  semarang: 'jawa-tengah',
  blora: 'jawa-tengah',
  cilacap: 'jawa-tengah',
  grobogan: 'jawa-tengah',
  surakarta: 'jawa-tengah',
  solo: 'jawa-tengah',
  magelang: 'jawa-tengah',
  purwokerto: 'jawa-tengah',
  // DI Yogyakarta
  yogyakarta: 'di-yogyakarta',
  sleman: 'di-yogyakarta',
  bantul: 'di-yogyakarta',
  // Jawa Timur
  surabaya: 'jawa-timur',
  malang: 'jawa-timur',
  sidoarjo: 'jawa-timur',
  mojokerto: 'jawa-timur',
  probolinggo: 'jawa-timur',
  bangkalan: 'jawa-timur',
  kediri: 'jawa-timur',
  jember: 'jawa-timur',
  batu: 'jawa-timur',
  // Bali
  bali: 'bali',
  denpasar: 'bali',
  badung: 'bali',
  ubud: 'bali',
  // Sumatera
  medan: 'sumatera-utara',
  padang: 'sumatera-barat',
  pekanbaru: 'riau',
  batam: 'kepulauan-riau',
  'bandar-lampung': 'lampung',
  metro: 'lampung',
  banyuasin: 'sumatera-selatan',
  palembang: 'sumatera-selatan',
  // Kalimantan
  berau: 'kalimantan-timur',
  samarinda: 'kalimantan-timur',
  balikpapan: 'kalimantan-timur',
  banjarmasin: 'kalimantan-selatan',
  pontianak: 'kalimantan-barat',
  // Timur
  ternate: 'maluku-utara',
  ambon: 'maluku',
  makassar: 'sulawesi-selatan',
  manado: 'sulawesi-utara',
  lombok: 'nusa-tenggara-barat',
  mataram: 'nusa-tenggara-barat',
};

const NAMA_PROVINSI: Record<string, string> = {
  'dki-jakarta': 'DKI Jakarta',
  'jawa-barat': 'Jawa Barat',
  banten: 'Banten',
  'jawa-tengah': 'Jawa Tengah',
  'di-yogyakarta': 'DI Yogyakarta',
  'jawa-timur': 'Jawa Timur',
  bali: 'Bali',
  'sumatera-utara': 'Sumatera Utara',
  'sumatera-barat': 'Sumatera Barat',
  riau: 'Riau',
  'kepulauan-riau': 'Kepulauan Riau',
  lampung: 'Lampung',
  'sumatera-selatan': 'Sumatera Selatan',
  'kalimantan-timur': 'Kalimantan Timur',
  'kalimantan-selatan': 'Kalimantan Selatan',
  'kalimantan-barat': 'Kalimantan Barat',
  'maluku-utara': 'Maluku Utara',
  maluku: 'Maluku',
  'sulawesi-selatan': 'Sulawesi Selatan',
  'sulawesi-utara': 'Sulawesi Utara',
  'nusa-tenggara-barat': 'Nusa Tenggara Barat',
};

/** Provinsi sebuah kota, dari slug kota. Null kalau kota tidak ada di tabel. */
export function provinsiKota(kotaSlug: string): Provinsi | null {
  const id = KOTA_PROVINSI[kotaSlug];
  if (!id) return null;
  const nama = NAMA_PROVINSI[id];
  return nama ? { id, nama } : null;
}

export function idProvinsi(kotaSlug: string): string | null {
  return KOTA_PROVINSI[kotaSlug] || null;
}
