"""Temukan acara Jakarta lewat Google Events (SerpAPI), lalu carikan link resminya lewat Bing.

Jalankan: python3 /root/tools/gserp_events.py [--tulis] [--maks N]
Hasil digabung ke /root/adaacara/public/data/extra-events.json dengan source="google".
"""
import json, os, re, sys, time, html, base64, datetime
import urllib.request, urllib.error, urllib.parse
from concurrent.futures import ThreadPoolExecutor

sys.path.insert(0, "/root/tools")
from megatix_jakarta import kategori_dari  # pemetaan kategori yang sama

KEY = os.environ.get("SERPAPI_API_KEY", "")
UA = {"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36",
      "Accept-Language": "id-ID,id;q=0.9,en;q=0.8"}
WIB = datetime.timezone(datetime.timedelta(hours=7))
EXTRA = "/root/adaacara/public/data/extra-events.json"
DB = "/root/adaacara/dist/data/events.json"
CACHE = "/root/tools/gserp_cache.json"

QUERIES = [
    "konser jakarta", "konser jakarta 2027", "festival jakarta", "pameran jakarta",
    "event jakarta desember 2026", "event jakarta januari 2027", "konser jakarta desember 2026",
    "teater jakarta", "standup jakarta", "event jakarta akhir pekan",
    # kota lain: halaman kota sudah jalan dan GSC menunjukkan klik dari Bandung,
    # Semarang, Blora, Sidoarjo. Stok kota itu ikut ditambah.
    "konser bandung", "festival bandung 2026", "event surabaya desember 2026",
    "konser semarang", "event yogyakarta 2026", "festival bali desember 2026",
]

# Domain yang dianggap kanal resmi/tiket. Selain ini ditolak.
BOLEH = ("loket.com", "megatix.co.id", "megatix.com", "tiket.com", "tix.id", "traveloka.com",
         "klook.com", "goersapp.com", "gotix.com", "blibli.com", "shopee.co.id",
         "pkentertainment", "colorasia", "soundrhythm", "ismaya", "ra.co",
         "jakartainternationalstadium", "ice-indonesia", "jcc.co.id", "gbk.id",
         "tamanismailmarzuki", "salihara", "mbloc.space", "ancol", "jis")
TOLAK = ("google.", "youtube.", "instagram.", "facebook.", "tiktok.", "twitter.", "x.com",
         "wikipedia.", "detik.", "kompas.", "tribun", "kumparan", "cnnindonesia", "liputan6",
         "suara.", "merdeka.", "tempo.", "antaranews", "reddit.", "pinterest.", "tripadvisor",
         "allevents", "10times", "eventbrite", "songkick", "bandsintown", "setlist")

NAMA_BULAN = {b: i for i, b in enumerate(
    ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"], 1)}


def get(url, timeout=25, hdr=None):
    h = dict(UA)
    if hdr:
        h.update(hdr)
    return urllib.request.urlopen(urllib.request.Request(url, headers=h), timeout=timeout).read().decode("utf-8", "ignore")


def cari_google_events(q):
    url = ("https://serpapi.com/search.json?engine=google_events&hl=id&gl=id&api_key=%s&q=%s"
           % (KEY, urllib.parse.quote(q)))
    try:
        d = json.loads(get(url, timeout=45))
    except Exception as e:
        print("  serpapi gagal:", q, str(e)[:60])
        return []
    return d.get("events_results", [])


def parse_tanggal(when, start_date):
    """'Dec 12, 6:30 PM' -> datetime WIB. Tahun ditebak dari bulan berjalan."""
    teks = (start_date or when or "").strip()
    m = re.match(r"([A-Za-z]{3})[a-z]*\s+(\d{1,2})", teks)
    if not m:
        return None
    bulan = NAMA_BULAN.get(m.group(1).lower()[:3])
    if not bulan:
        return None
    hari = int(m.group(2))
    jam, menit = 19, 0
    j = re.search(r"(\d{1,2}):(\d{2})\s*(AM|PM)", when or "")
    if j:
        jam, menit = int(j.group(1)) % 12, int(j.group(2))
        if j.group(3).upper() == "PM":
            jam += 12
    kini = datetime.datetime.now(WIB)
    tahun = kini.year
    if bulan < kini.month or (bulan == kini.month and hari < kini.day):
        tahun += 1
    try:
        return datetime.datetime(tahun, bulan, hari, jam, menit, tzinfo=WIB)
    except ValueError:
        return None


def bing(q):
    url = "https://www.bing.com/search?q=%s&setlang=id&cc=ID" % urllib.parse.quote(q)
    try:
        h = get(url, timeout=25)
    except Exception:
        return []
    tautan = []
    for m in re.finditer(r'<h2[^>]*>\s*<a[^>]+href="([^"]+)"', h):
        u = html.unescape(m.group(1))
        if "bing.com/ck/a" in u:
            mm = re.search(r"[?&]u=a1([A-Za-z0-9_\-]+)", u)
            if not mm:
                continue
            s64 = mm.group(1)
            s64 += "=" * (-len(s64) % 4)
            try:
                u = base64.urlsafe_b64decode(s64).decode("utf-8", "ignore")
            except Exception:
                continue
        tautan.append(u)
    bersih = []
    for u in tautan:
        d = urllib.parse.urlparse(u).netloc.lower().replace("www.", "")
        if any(t in d for t in TOLAK):
            continue
        bersih.append((d, u))
    return bersih


def _kata(t):
    return {w for w in re.findall(r"[a-z0-9]+", (t or "").lower()) if len(w) > 2}


def _verifikasi(url, judul, venue):
    """Halaman kandidat harus benar-benar memuat judul acara dan konteks Jakarta/venue."""
    try:
        h = get(url, timeout=18)
    except Exception:
        return False, None
    if len(h) < 800:
        return False, None
    kepala = " ".join(re.findall(r"<(?:title|h1)[^>]*>(.*?)</(?:title|h1)>", h, re.S))[:3000]
    og = re.search(r'<meta[^>]+property=["\']og:title["\'][^>]+content=["\']([^"\']+)', h, re.I)
    teks = _kata(kepala + " " + (og.group(1) if og else ""))
    target = _kata(judul)
    if not target:
        return False, None
    cocok = len(target & teks)
    if cocok < max(2, int(len(target) * 0.5)):
        return False, None
    badan = h.lower()
    if "jakarta" not in badan and (venue or "").lower()[:12] not in badan:
        return False, None
    img = og_image_dari(h)
    return True, img


def og_image_dari(h):
    m = re.search(r'<meta[^>]+property=["\']og:image["\'][^>]+content=["\']([^"\']+)', h, re.I)
    if not m:
        m = re.search(r'<meta[^>]+content=["\']([^"\']+)["\'][^>]+property=["\']og:image["\']', h, re.I)
    return html.unescape(m.group(1)) if m else None


def cari_link(judul, venue, kota):
    """Cari halaman resmi terverifikasi: kumpulkan kandidat, verifikasi paralel."""
    kueri = [f'"{judul}" {kota} tiket', f'"{judul}" site:loket.com', f'"{judul}" site:megatix.co.id']
    kandidat, dilihat = [], set()
    for q in kueri:
        for d, u in bing(q):
            if u in dilihat:
                continue
            dilihat.add(u)
            kandidat.append((d, u))
        if len(kandidat) >= 10:
            break
        time.sleep(0.5)

    # yang domainnya resmi dicoba lebih dulu
    kandidat.sort(key=lambda x: 0 if any(b in x[0] for b in BOLEH) else 1)

    def coba(pasangan):
        d, u = pasangan
        ok, img = _verifikasi(u, judul, venue)
        return (u, img) if ok else None

    with ThreadPoolExecutor(max_workers=6) as ex:
        for hasil in ex.map(coba, kandidat[:8]):
            if hasil:
                return hasil
    return None, None


def og_image(url):
    try:
        h = get(url, timeout=20)
    except Exception:
        return None
    m = re.search(r'<meta[^>]+property=["\']og:image["\'][^>]+content=["\']([^"\']+)', h, re.I)
    if not m:
        m = re.search(r'<meta[^>]+content=["\']([^"\']+)["\'][^>]+property=["\']og:image["\']', h, re.I)
    return html.unescape(m.group(1)) if m else None


def kunci(t):
    return re.sub(r"[^a-z0-9]+", "", (t or "").lower())[:40]


def main():
    tulis = "--tulis" in sys.argv
    maks = 40
    if "--maks" in sys.argv:
        maks = int(sys.argv[sys.argv.index("--maks") + 1])
    if not KEY:
        print("SERPAPI_API_KEY kosong")
        return

    cache = json.load(open(CACHE)) if os.path.exists(CACHE) else {}
    kandidat = {}
    for q in QUERIES:
        ev = cari_google_events(q)
        print(f"{q:34} {len(ev)}")
        for e in ev:
            t = e.get("title")
            if t and t not in kandidat:
                kandidat[t] = e
        time.sleep(0.3)
    print("kandidat unik:", len(kandidat))

    ada = set()
    if os.path.exists(DB):
        for x in json.load(open(DB)):
            ada.add(kunci(x.get("t") or x.get("title")))
    lama = json.load(open(EXTRA)) if os.path.exists(EXTRA) else []
    for x in lama:
        ada.add(kunci(x.get("title")))

    hasil, dilewat = [], []
    for judul, e in list(kandidat.items()):
        if kunci(judul) in ada:
            dilewat.append((judul, "sudah ada"))
            continue
        alamat = " ".join(e.get("address") or []) + " " + (e.get("venue", {}) or {}).get("name", "")
        if "jakarta" not in alamat.lower() and "jabodetabek" not in alamat.lower():
            dilewat.append((judul, "bukan jakarta"))
            continue
        if len(hasil) >= maks:
            break
        dt = parse_tanggal(e.get("date", {}).get("when"), e.get("date", {}).get("start_date"))
        if not dt or dt < datetime.datetime.now(WIB):
            dilewat.append((judul, "tanggal"))
            continue

        venue = (e.get("venue", {}) or {}).get("name") or ""
        if judul not in cache:
            u, img0 = cari_link(judul, venue, "Jakarta")
            cache[judul] = {"url": u, "img": img0}
            time.sleep(0.6)
        info = cache.get(judul) or {}
        u = info.get("url")
        if not u:
            dilewat.append((judul, "link tidak terverifikasi"))
            continue

        img = info.get("img") or e.get("thumbnail")
        hasil.append({
            "slug": re.sub(r"[^a-z0-9]+", "-", (judul + "-" + dt.strftime("%Y-%m-%d")).lower()).strip("-")[:80],
            "title": html.unescape(judul),
            "start_datetime": dt.isoformat(),
            "end_datetime": dt.isoformat(),
            "city": "Jakarta",
            "area": (e.get("address") or ["", "Jakarta"])[-1].replace(", Indonesia", "").strip() or "Jakarta",
            "venue": {"name": venue, "address": (e.get("address") or ["", ""])[0]},
            "category": kategori_dari(judul, venue),
            "description": f"{judul} di {venue} pada {dt.strftime('%d %B %Y')}. Tiket lewat kanal resmi penyelenggara.",
            "organizer": info.get("domain") or "",
            "url": u,
            "image": img,
            "is_free": False,
            "price_note": "Cek harga",
            "source": "google",
        })
        print(f"  + {dt:%d %b %Y} | {judul[:44]:44} | {info.get('domain')}")

    json.dump(cache, open(CACHE, "w"), ensure_ascii=False, indent=1)
    print(f"\nlolos {len(hasil)} · dilewat {len(dilewat)}")
    from collections import Counter
    print("alasan dilewat:", Counter([a for _, a in dilewat]).most_common())
    for j, a in dilewat[:8]:
        print("   -", a, "|", j[:50])

    if tulis and hasil:
        sisa = [x for x in lama if x.get("source") != "google"]
        gabung = sisa + hasil
        gabung.sort(key=lambda x: x.get("start_datetime") or "")
        json.dump(gabung, open(EXTRA, "w"), ensure_ascii=False, indent=1)
        print("ditulis:", EXTRA, len(gabung), "entri")


if __name__ == "__main__":
    main()
