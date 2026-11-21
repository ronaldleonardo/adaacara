import type { APIRoute } from 'astro';
import { fetchEvents, pageEvents, priceInfo } from '../lib/events';

// Feed kalender yang bisa dilangganan sekali ke Google Calendar / Apple Calendar.
// URL-nya stabil, isinya berubah tiap rebuild (per jam), jadi acara baru otomatis muncul
// di HP orang tanpa mereka buka situs lagi. Ini mesin retensi, bukan sekadar tombol export.

const SITE = 'adaacara.id';

function esc(s: string): string {
  return String(s ?? '')
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r?\n/g, '\\n');
}

// RFC 5545: baris maks 75 oktet, lanjutan diawali spasi.
function fold(line: string): string {
  const bytes = Buffer.from(line, 'utf8');
  if (bytes.length <= 75) return line;
  const out: string[] = [];
  let buf: number[] = [];
  for (const b of bytes) {
    buf.push(b);
    if (buf.length >= 74) {
      out.push(Buffer.from(buf).toString('utf8'));
      buf = [];
    }
  }
  if (buf.length) out.push(Buffer.from(buf).toString('utf8'));
  return out[0] + out.slice(1).map((s) => '\r\n ' + s).join('');
}

function toUtc(iso: string): string {
  const d = new Date(iso);
  if (isNaN(d.getTime())) return '';
  return d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
}

export const GET: APIRoute = async () => {
  const all = await fetchEvents();
  // Sumbernya pageEvents(): tautan "Sumber" di tiap entri harus menunjuk halaman
  // yang benar-benar ada, dan duplikat judul+tanggal nggak masuk dua kali.
  const upcoming = pageEvents(all).sort(
    (a, b) => new Date(a.start_datetime).getTime() - new Date(b.start_datetime).getTime()
  );

  const now = toUtc(new Date().toISOString());
  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//AdaAcara//Kalender Acara Jakarta//ID',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'X-WR-CALNAME:Acara Jakarta - AdaAcara',
    'X-WR-CALDESC:Acara mendatang di Jakarta, diperbarui otomatis dari adaacara.id',
    'X-WR-TIMEZONE:Asia/Jakarta',
    'REFRESH-INTERVAL;VALUE=DURATION:PT12H',
    'X-PUBLISHED-TTL:PT12H',
  ];

  for (const e of upcoming) {
    const start = toUtc(e.start_datetime);
    const end = toUtc(e.end_datetime || e.start_datetime);
    if (!start) continue;
    const price = priceInfo(e);
    const tempat = [e.venue?.name, e.city].filter(Boolean).join(', ');
    const desc = [
      e.description || '',
      `Harga: ${price.label}`,
      e.url ? `Info/tiket: ${e.url}` : '',
      `Sumber: https://${SITE}/e/${e.slug}/`,
    ]
      .filter(Boolean)
      .join('\n');

    lines.push(
      'BEGIN:VEVENT',
      `UID:${e.slug}@${SITE}`,
      `DTSTAMP:${now}`,
      `DTSTART:${start}`,
      `DTEND:${end}`,
      fold(`SUMMARY:${esc(e.title)}`),
      fold(`LOCATION:${esc(tempat)}`),
      fold(`DESCRIPTION:${esc(desc)}`),
      `URL:https://${SITE}/e/${e.slug}/`,
      `CATEGORIES:${esc((e.category || []).join(','))}`,
      'STATUS:CONFIRMED',
      'TRANSP:OPAQUE',
      'END:VEVENT'
    );
  }

  lines.push('END:VCALENDAR');

  return new Response(lines.join('\r\n') + '\r\n', {
    headers: {
      'Content-Type': 'text/calendar; charset=utf-8',
      'Content-Disposition': 'inline; filename="adaacara-jakarta.ics"',
      'Cache-Control': 'public, max-age=1800',
    },
  });
};
