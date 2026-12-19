import type { APIRoute } from 'astro';
import { fetchEvents, pageEvents, priceInfo, rentangAcara, berlakuLabel, zonaKota, urlTiket } from '../lib/events';

// Feed kalender yang bisa dilangganan sekali ke Google Calendar / Apple Calendar.
// URL-nya stabil, isinya berubah tiap rebuild (per jam), jadi acara baru otomatis muncul
// di HP orang tanpa mereka buka situs lagi. Ini mesin retensi, bukan sekadar tombol export.
//
// P40 (22 Nov 2026): feed ini sebelumnya rusak di empat titik, semuanya kelihatan dari
// hasil build, bukan dari kode:
//   1. fold() memotong per OKTET, jadi teks non-ASCII (Cyrillic, emoji, aksen) terbelah
//      di tengah karakter dan jadi U+FFFD. Live: 718 karakter rusak. Sekarang potong
//      per karakter, oktetnya yang dihitung.
//   2. 105 VEVENT sudah mulai sebelum hari build (mis. yacht tour 11 Januari) karena
//      end_datetime sumber berupa "rentang berlaku" 11 bulan, bukan durasi acara.
//      Feed sekarang cuma acara yang belum mulai + acara pendek yang sedang berjalan.
//   3. Rentang palsu (validity window) bikin satu acara menutupi kalender setahun.
//      Rentang > 7 hari dipadatkan jadi satu pertemuan, tanggal akhirnya tetap
//      disebut di deskripsi ("Berlaku sampai ...").
//   4. ProDID/CALNAME bilang "Jakarta" padahal 819 dari 966 acara di Bali, dan
//      ukurannya 1,6 MB (batas praktis langganan Google sekitar 1 MB). Deskripsi
//      sekarang dipadatkan ~400 karakter, tautan lengkap tetap ada.

const SITE = 'adaacara.id';
const BATAS_DESKRIPSI = 400;

function esc(s: string): string {
  return String(s ?? '')
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r?\n/g, '\\n');
}

// RFC 5545: baris maks 75 oktet, lanjutan diawali satu spasi. Batas dihitung dalam
// oktet, tapi pemotongan HARUS di batas karakter: memotong byte mentah lalu
// Buffer.toString('utf8') menghasilkan U+FFFD untuk karakter multi-byte yang kebelah.
function fold(line: string): string {
  const LIMIT = 75;
  const out: string[] = [];
  let cur = '';
  let bytes = 0;
  for (const ch of line) {
    const b = Buffer.byteLength(ch, 'utf8');
    const limit = out.length === 0 ? LIMIT : LIMIT - 1; // lanjutan kehilangan 1 oktet buat spasi
    if (bytes + b > limit) {
      out.push(cur);
      cur = '';
      bytes = 0;
    }
    cur += ch;
    bytes += b;
  }
  if (cur) out.push(cur);
  if (!out.length) return '';
  return out[0] + out.slice(1).map((s) => '\r\n ' + s).join('');
}

function toUtc(d: Date): string {
  if (isNaN(d.getTime())) return '';
  return d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
}

function potongTeks(teks: string, batas: number): string {
  const t = (teks || '').trim();
  if (t.length <= batas) return t;
  const potong = t.slice(0, batas);
  const spasi = potong.lastIndexOf(' ');
  return (spasi > batas * 0.6 ? potong.slice(0, spasi) : potong).replace(/[\s,;:.]+$/, '') + '...';
}

export const GET: APIRoute = async () => {
  const all = await fetchEvents();
  // Sumbernya pageEvents(): tautan "Sumber" di tiap entri harus menunjuk halaman
  // yang benar-benar ada, dan duplikat judul+tanggal nggak masuk dua kali.
  const upcoming = pageEvents(all).sort(
    (a, b) => new Date(a.start_datetime).getTime() - new Date(b.start_datetime).getTime()
  );

  const now = new Date();
  const nowUtc = toUtc(now);
  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//AdaAcara//Acara Mendatang Indonesia//ID',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    fold('X-WR-CALNAME:Acara Mendatang di Indonesia - AdaAcara'),
    fold('X-WR-CALDESC:Acara mendatang dari semua kota di adaacara.id, diperbarui otomatis tiap jam'),
    'X-WR-TIMEZONE:Asia/Jakarta',
    'REFRESH-INTERVAL;VALUE=DURATION:PT12H',
    'X-PUBLISHED-TTL:PT12H',
  ];

  let jumlah = 0;
  for (const e of upcoming) {
    const mulai = new Date(e.start_datetime);
    if (isNaN(mulai.getTime())) continue;
    // P48: definisi "jendela berlaku" (rentang > 7 hari) sekarang satu tempat di
    // lib/events.ts, dipakai halaman detail, kartu, share WA, dan JSON-LD sekaligus.
    const rentang = rentangAcara(e.start_datetime, e.end_datetime, !!e.rentang_nyata);
    const selesaiSumber = rentang.selesai ? new Date(rentang.selesai) : mulai;
    const selesai = isNaN(selesaiSumber.getTime()) || selesaiSumber.getTime() < mulai.getTime()
      ? mulai
      : selesaiSumber;
    // Rentang > 7 hari dianggap jendela berlaku (validity window), bukan durasi acara.
    const jendelaBerlaku = rentang.jendela;

    // Feed = acara yang belum selesai. Jendela berlaku (validity window) diukur dari
    // tanggal mulainya: kalau tanggal mulai sudah lewat, entri itu cuma sampah kalender.
    // Dulu 20 entri spa/workshop Bali masuk feed padahal sesinya sudah selesai kemarin.
    const belumMulai = mulai.getTime() >= now.getTime() - 30 * 60 * 1000;
    const belumSelesai = selesai.getTime() >= now.getTime();
    if (jendelaBerlaku ? !belumMulai : !belumSelesai) continue;

    const start = toUtc(mulai);
    if (!start) continue;
    // Jendela berlaku dipadatkan jadi satu pertemuan 3 jam, tanggal akhirnya tetap
    // dicatat di deskripsi supaya orang tahu masih berlaku sampai kapan.
    const akhir = jendelaBerlaku ? new Date(mulai.getTime() + 3 * 3600 * 1000) : selesai;
    const end = toUtc(akhir <= mulai ? new Date(mulai.getTime() + 3 * 3600 * 1000) : akhir);

    const price = priceInfo(e);
    const tempat = [e.venue?.name, e.city].filter(Boolean).join(', ');
    const desc = [
      potongTeks(e.description || '', BATAS_DESKRIPSI),
      // Tanggal akhir jendela berlaku diambil dari helper (selesai sudah dipadatkan 3 jam).
      berlakuLabel(rentang, zonaKota(e.city).tz),
      `Harga: ${price.label}`,
      urlTiket(e) ? `Info/tiket: ${urlTiket(e)}` : '',
      `Sumber: https://${SITE}/e/${e.slug}/`,
    ]
      .filter(Boolean)
      .join('\n');

    lines.push(
      'BEGIN:VEVENT',
      fold(`UID:${e.slug}@${SITE}`),
      `DTSTAMP:${nowUtc}`,
      `DTSTART:${start}`,
      `DTEND:${end}`,
      fold(`SUMMARY:${esc(e.title)}`),
      fold(`LOCATION:${esc(tempat)}`),
      fold(`DESCRIPTION:${esc(desc)}`),
      fold(`URL:https://${SITE}/e/${e.slug}/`),
      // CATEGORIES pakai koma sebagai pemisah, jadi jangan di-escape seperti teks biasa.
      fold(`CATEGORIES:${(e.category || []).map((c) => String(c).replace(/[\\;,]/g, ' ')).join(',')}`),
      'STATUS:CONFIRMED',
      'TRANSP:OPAQUE',
      'END:VEVENT'
    );
    jumlah += 1;
  }

  lines.push('END:VCALENDAR');

  return new Response(lines.join('\r\n') + '\r\n', {
    headers: {
      'Content-Type': 'text/calendar; charset=utf-8',
      'Content-Disposition': 'inline; filename="adaacara.ics"',
      'Cache-Control': 'public, max-age=1800',
      // Biar angka di badan feed gampang dicek dari luar tanpa unduh ulang.
      'X-Event-Count': String(jumlah),
    },
  });
};
