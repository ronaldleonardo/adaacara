// Indeks pencarian. Dibuat sekali saat build, dipakai /cari/ di browser.
// Cuma field yang dibutuhkan untuk cari + tampil ringkas, bukan payload penuh.
import { fetchEvents, isPast, sortByDate } from '../../lib/events';

export async function GET() {
  const events = sortByDate((await fetchEvents()).filter((e) => !isPast(e)));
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
