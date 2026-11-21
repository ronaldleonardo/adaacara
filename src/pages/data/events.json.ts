// Indeks pencarian. Dibuat sekali saat build, dipakai /cari/ di browser.
// Cuma field yang dibutuhkan untuk cari + tampil ringkas, bukan payload penuh.
import { fetchEvents, sortByDate, pageEvents } from '../../lib/events';

export async function GET() {
  // Samakan dengan halaman yang benar-benar dibangun: Jakarta, belum lewat, tanpa dobel.
  const events = sortByDate(pageEvents(await fetchEvents()));
  const ringkas = events.map((e) => ({
    s: e.slug,
    t: e.title,
    v: e.venue?.name || '',
    c: e.city,
    k: e.category.join(','),
    d: e.start_datetime,
    p: e.price?.label || '',
    f: e.is_free ? 1 : 0,
  }));

  return new Response(JSON.stringify(ringkas), {
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'public, max-age=3600',
    },
  });
}
