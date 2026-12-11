import { isPast, type EventItem } from './events';

// Semua perhitungan tanggal di sini pakai jam Jakarta (UTC+7), bukan jam server.
// Server jalan di UTC — tanpa offset ini "hari ini" bisa mundur/maju 7 jam.
export const JKT_OFFSET_MS = 7 * 60 * 60 * 1000;
export const DAY_MS = 24 * 60 * 60 * 1000;

export interface JktParts {
  y: number;
  m: number;
  d: number;
  dow: number; // 0 = Minggu
  /** tengah malam hari ini di Jakarta, dalam epoch ms */
  midnightMs: number;
}

export function jakartaToday(now: Date = new Date()): JktParts {
  const shifted = new Date(now.getTime() + JKT_OFFSET_MS);
  const y = shifted.getUTCFullYear();
  const m = shifted.getUTCMonth();
  const d = shifted.getUTCDate();
  const dow = shifted.getUTCDay();
  const midnightMs = Date.UTC(y, m, d) - JKT_OFFSET_MS;
  return { y, m, d, dow, midnightMs };
}

/** Rentang satu hari Jakarta, digeser `offsetDays` dari hari ini. */
export function dayRange(offsetDays = 0, now: Date = new Date()) {
  const t = jakartaToday(now);
  const start = t.midnightMs + offsetDays * DAY_MS;
  return { start, end: start + DAY_MS };
}

/**
 * Tujuh hari ke depan: hari ini 00:00 sampai 7 hari kemudian (jam Jakarta).
 * Dipakai beranda ("Minggu Ini") dan /jakarta/minggu-ini/ supaya angka di beranda
 * sama dengan jumlah kartu di halaman yang ditautkannya.
 */
export function weekRange(now: Date = new Date()) {
  const t = jakartaToday(now);
  return { start: t.midnightMs, end: t.midnightMs + 7 * DAY_MS };
}

/** Akhir pekan terdekat: Sabtu 00:00 sampai Senin 00:00 waktu Jakarta. */
export function weekendRange(now: Date = new Date()) {
  const t = jakartaToday(now);
  let start: number;
  if (t.dow === 0) {
    start = t.midnightMs - DAY_MS; // hari Minggu: akhir pekan sudah jalan sejak Sabtu
  } else if (t.dow === 6) {
    start = t.midnightMs; // Sabtu
  } else {
    start = t.midnightMs + (6 - t.dow) * DAY_MS; // Sabtu berikutnya
  }
  return { start, end: start + 2 * DAY_MS };
}

export function fmtShort(ms: number): string {
  const s = new Date(ms + JKT_OFFSET_MS);
  const bulan = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  return `${s.getUTCDate()} ${bulan[s.getUTCMonth()]}`;
}

export function fmtLong(ms: number): string {
  const s = new Date(ms + JKT_OFFSET_MS);
  const hari = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
  const bulan = [
    'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
    'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
  ];
  return `${hari[s.getUTCDay()]}, ${s.getUTCDate()} ${bulan[s.getUTCMonth()]} ${s.getUTCFullYear()}`;
}

export type WaktuBucket = 'pagi' | 'siang' | 'malam';

/**
 * Jam mulai acara untuk chip Pagi/Siang/Malam di hub "hari ini".
 * Ambangnya sama dengan ?waktu= di API Atlas: pagi sebelum 12.00, siang 12.00 sampai
 * 16.59, malam 17.00 ke atas (jam WIB). Acara yang sudah mulai sebelum hari ini
 * (pameran, pass, festival yang jalan sejak kemarin) tidak punya jam mulai hari ini,
 * jadi tidak masuk bucket mana pun: dia tetap tampil di Semua, dan chip menghitung
 * berapa acara seperti itu supaya pengunjung tahu ke mana mereka pergi.
 */
export function bucketWaktu(
  e: { start_datetime: string; end_datetime?: string | null },
  mulaiHariMs: number
): WaktuBucket[] {
  const t = new Date(e.start_datetime).getTime();
  if (!Number.isFinite(t)) return [];
  if (t < mulaiHariMs) return [];
  const jam = new Date(t + JKT_OFFSET_MS).getUTCHours();
  // Jam 00.00 berarti sumber cuma mengirim tanggal (lihat tanpaJam()). Dulu acara
  // seperti "Dinner with New Friends" masuk chip Pagi karena jam 0 < 12, jadi
  // pengunjung yang klik Pagi dapat acara makan malam tanpa jam.
  if (jam === 0) return [];
  return [jam < 12 ? 'pagi' : jam < 17 ? 'siang' : 'malam'];
}

/** Acara yang sudah berjalan sebelum hari ini (tanpa jam mulai hari ini). */
export function sudahBerjalan(e: { start_datetime: string }, mulaiHariMs: number): boolean {
  const t = new Date(e.start_datetime).getTime();
  return Number.isFinite(t) && t < mulaiHariMs;
}

/**
 * Event yang beririsan dengan rentang waktu. Event multi-hari yang mulai sebelum
 * rentang tetap ikut selama belum selesai (misal pameran 3 hari).
 */
export function eventsInRange(events: EventItem[], start: number, end: number): EventItem[] {
  return events
    .filter((e) => {
      const s = new Date(e.start_datetime).getTime();
      if (isNaN(s)) return false;
      const eEnd = new Date(e.end_datetime || e.start_datetime).getTime();
      const finish = isNaN(eEnd) ? s : eEnd;
      return s < end && finish >= start;
    })
    .sort((a, b) => new Date(a.start_datetime).getTime() - new Date(b.start_datetime).getTime());
}

export function ongoingOrUpcoming(events: EventItem[]): EventItem[] {
  return events.filter((e) => !isPast(e));
}
