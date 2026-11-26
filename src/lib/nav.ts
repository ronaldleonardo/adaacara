import {
  fetchEvents,
  categoriesOf,
  jakartaShows,
  cityHubs,
  priceSplitCities,
  monthSplitCities,
  slugifyCity,
  monthLabel,
  MIN_ACARA_KOTA,
} from './events';

/**
 * Nav header/footer yang ikut kota halaman ini (P53).
 *
 * Dulu BaseLayout selalu mengirim "Semua Acara" -> /jakarta/ dan 3-5 tautan
 * /jakarta/<kategori>/ dari SEMUA 1100+ halaman, termasuk 800 halaman Bali dan
 * setiap hub kota: tautan internal lintas kota yang tidak nyambung dengan isi
 * halaman, dan hub kategori memang cuma dibangun untuk Jakarta (P7).
 *
 * Sekarang: kalau halaman berada di kota yang punya hub, "Semua Acara" menunjuk
 * hub kota itu dan deretan kategori diganti pintasan yang benar-benar dibangun
 * untuk kota itu (gratis/berbayar + hub bulan). Halaman Jakarta/internasional
 * (beranda, /cari/, /kota/, /jabodetabek/, /kirim/) tetap memakai kategori Jakarta.
 */

export interface NavLink {
  href: string;
  label: string;
}

export interface NavKonteks {
  kotaSlug: string | null;
  kotaNama: string | null;
  semuaHref: string;
  semuaLabel: string;
  /**
   * Tautan "Hari Ini" untuk nav atas (P75, brief GSC Atlas). Rute /jakarta/hari-ini/
   * cuma ada untuk Jakarta, jadi halaman kota lain mengirim null daripada menaut
   * lintas kota.
   */
  hariIniHref: string | null;
  /** Kategori Jakarta (cuma dipakai kalau halaman tidak terikat kota lain). */
  kategori: NavLink[];
  /** Pintasan kota ini: gratis/berbayar + hub bulan yang sudah diindeks. */
  pintasan: NavLink[];
}

interface PetaNav {
  hubs: Map<string, { nama: string; count: number }>;
  jakartaKategori: NavLink[];
  split: Map<string, { layak: boolean }>;
  bulan: Map<string, NavLink[]>;
}

// Satu kali per build, bukan tiap halaman: rebuild jalan per jam dan
// BaseLayout dirender 1100+ kali.
let petaCache: Promise<PetaNav> | null = null;

function petaNav(): Promise<PetaNav> {
  if (!petaCache) {
    petaCache = (async () => {
      const all = await fetchEvents();
      const hubs = new Map<string, { nama: string; count: number }>();
      for (const c of cityHubs(all)) hubs.set(c.slug, { nama: c.nama, count: c.count });

      // Kategori Jakarta: sumbernya sama dengan getStaticPaths /jakarta/[kategori].astro,
      // jadi tautannya tidak pernah menunjuk hub yang tidak dibangun.
      const jakartaKategori = categoriesOf(jakartaShows(all)).map((c) => ({
        href: `/jakarta/${c.slug}/`,
        label: c.label,
      }));

      const split = new Map<string, { layak: boolean }>();
      for (const c of priceSplitCities(all)) split.set(c.slug, { layak: c.layak });

      const bulan = new Map<string, NavLink[]>();
      for (const m of monthSplitCities(all)) {
        // Hub bulan tipis / bulan lewat itu noindex: jangan dijadikan navigasi.
        if (!m.layak || m.jumlah < MIN_ACARA_KOTA) continue;
        const arr = bulan.get(m.slug) || [];
        arr.push({ href: `/${m.slug}/${m.bulan}/`, label: monthLabel(m.bulan) });
        bulan.set(m.slug, arr);
      }

      return { hubs, jakartaKategori, split, bulan };
    })();
  }
  return petaCache;
}

/** Rute statis yang kebetulan bisa bentrok dengan slug kota. */
const BUKAN_KOTA = new Set(['e', 'cari', 'kirim', 'kota', 'jakarta', 'jabodetabek', '404']);

export async function konteksNav(pathname: string, kotaProp?: string): Promise<NavKonteks> {
  const { hubs, jakartaKategori, split, bulan } = await petaNav();
  // build.format 'file' membuat Astro.url.pathname berakhir ".html" (/bali.html),
  // jadi segmen pertama dibersihkan dulu sebelum dicocokkan ke slug kota.
  const seg = ((pathname || '/').split('/').filter(Boolean)[0] || '')
    .replace(/\.html?$/i, '')
    .toLowerCase();

  // Halaman detail (/e/<slug>/) tidak membawa kota di URL, jadi halaman itu
  // mengirim kota acaranya lewat prop. Kalau kotanya cuma alias Jakarta
  // (Jakarta Pusat/Selatan/...), kotaProp tidak cocok hub mana pun -> jatuh ke
  // konteks Jakarta, tepat seperti /jakarta/.
  const slugProp = kotaProp ? slugifyCity(kotaProp) : '';
  const slug = slugProp && hubs.has(slugProp) ? slugProp : (BUKAN_KOTA.has(seg) ? null : hubs.has(seg) ? seg : null);

  if (!slug) {
    return {
      kotaSlug: null,
      kotaNama: null,
      semuaHref: '/jakarta/',
      semuaLabel: 'Semua Acara',
      hariIniHref: '/jakarta/hari-ini/',
      kategori: jakartaKategori,
      pintasan: [],
    };
  }

  const nama = hubs.get(slug)!.nama;
  const pintasan: NavLink[] = [];
  if (split.get(slug)?.layak) {
    pintasan.push({ href: `/${slug}/gratis/`, label: 'Gratis' });
    pintasan.push({ href: `/${slug}/berbayar/`, label: 'Berbayar' });
  }
  for (const b of (bulan.get(slug) || []).slice(0, 3)) pintasan.push(b);

  return {
    kotaSlug: slug,
    kotaNama: nama,
    semuaHref: `/${slug}/`,
    semuaLabel: `Acara ${nama}`,
    hariIniHref: slug === 'jakarta' ? '/jakarta/hari-ini/' : null,
    kategori: [],
    pintasan,
  };
}
