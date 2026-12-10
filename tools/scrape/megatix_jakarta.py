"""Ambil event Jakarta dari Megatix lewat sitemap + JSON-LD, gabung ke extra-events.json.

Jalankan:  python3 /root/tools/megatix_jakarta.py [--tulis]
Tanpa --tulis cuma laporan.
"""
import json, re, sys, html, datetime, urllib.request, urllib.error
from concurrent.futures import ThreadPoolExecutor

UA = {"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36",
      "Accept-Language": "id-ID,id;q=0.9"}
WIB = datetime.timezone(datetime.timedelta(hours=7))
EXTRA = "/root/adaacara/public/data/extra-events.json"
SITEMAP = "https://www.megatix.co.id/sitemap.xml"

def get(url, timeout=25):
    return urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=timeout).read().decode("utf-8", "ignore")

def blocks(h):
    out = []
    for b in re.findall(r'<script[^>]*application/ld\+json[^>]*>(.*?)</script>', h, re.S):
        try:
            d = json.loads(b.strip())
            out += d if isinstance(d, list) else [d]
        except Exception:
            pass
    return out

KATEGORI = [
    (("musical", "musikal", "teater", "theatre", "drama", "tari", "ballet", "opera", "wayang", "puppet"), "teater"),
    (("workshop", "class", "kelas", "bootcamp", "kursus", "training"), "workshop"),
    (("festival", "fest", "bazaar", "fair", "carnival", "sessions", "warehouse project"), "festival"),
    (("pameran", "exhibition", "expo", "seni rupa", "gallery"), "pameran"),
    (("kuliner", "dining", "food", "tasting", "brunch", "cooking"), "kuliner"),
    (("kids", "anak", "family", "keluarga", "dongeng", "children"), "keluarga"),
    (("marathon", "half marathon", "fun run", "run", "race", "10k", "yoga", "fitness", "sepeda", "basket", "futsal", "triathlon"), "olahraga"),
    (("flea market", "shopping", "belanja"), "belanja"),
    (("concert", "konser", "live", "tour", "orchestra", "symphony", "tribute", "jazz", " dj ", "band"), "konser"),
]

# Petunjuk dari nama venue kalau judulnya nggak menyebut jenis acara.
VENUE_HINT = [
    (("graha bakti budaya", "teater besar", "teater kecil", "salihara", "taman ismail marzuki"), "teater"),
    (("concert hall", "jazz", "live house", "hall"), "konser"),
    (("indonesia arena", "gelora bung karno", "tennis indoor", "hall basket", "istan", "sentul", "beach city"), "konser"),
]


def kategori_dari(judul: str, venue: str = "") -> list:
    def cocok(teks, kunci):
        return re.search(r"(?<![a-z0-9])" + re.escape(kunci.strip()) + r"(?![a-z0-9])", teks) is not None

    for teks, sumber in ((judul.lower(), KATEGORI), (venue.lower(), VENUE_HINT)):
        for kunci, kat in sumber:
            if any(cocok(teks, k) for k in kunci):
                return [kat]
    return ["komunitas"]


def area_dari(addr: dict) -> str:
    loc = (addr.get("addressLocality") or "").strip()
    if loc:
        return loc
    return "Jakarta"

def slug_dari(url: str) -> str:
    s = url.rstrip("/").split("/")[-1]
    return re.sub(r"[^a-z0-9]+", "-", s.lower()).strip("-")

def ambil(u):
    try:
        h = get(u)
    except Exception:
        return None
    evs = [x for x in blocks(h) if x.get("@type") == "Event"]
    if not evs:
        return None
    e = evs[0]
    loc = e.get("location") or {}
    if not isinstance(loc, dict):
        loc = {}
    addr = loc.get("address") if isinstance(loc.get("address"), dict) else {}
    kota = " ".join(str(addr.get(k, "")) for k in ("addressLocality", "addressRegion")).lower()
    venue = loc.get("name") or ""
    if "jakarta" not in (kota + " " + venue).lower():
        return None
    mulai = e.get("startDate") or ""
    if not mulai:
        return None
    try:
        dt = datetime.datetime.fromisoformat(mulai)
    except Exception:
        return None
    # Megatix menulis offset +08:00 walau acaranya di Jakarta. Jam dindingnya yang benar,
    # jadi offset diganti +07:00 supaya nggak geser satu jam.
    dt = dt.replace(tzinfo=WIB)
    if dt < datetime.datetime.now(WIB) - datetime.timedelta(hours=6):
        return None

    offers = e.get("offers") or {}
    if isinstance(offers, list):
        offers = offers[0] if offers else {}
    harga = offers.get("price") or offers.get("lowPrice")
    gratis = str(harga) in ("0", "0.0", "") and bool(harga)
    judul = html.unescape(e.get("name") or "").strip()
    if not judul:
        return None

    img = e.get("image")
    if isinstance(img, list):
        img = img[0] if img else None

    akhir = e.get("endDate") or mulai
    deskripsi = (
        f"{judul} digelar di {venue}, {area_dari(addr)} pada "
        f"{dt.strftime('%d %B %Y')}. Tiket resmi dijual lewat Megatix."
    )
    return {
        "slug": slug_dari(u),
        "title": judul,
        "start_datetime": dt.isoformat(),
        "end_datetime": akhir,
        "city": "Jakarta",
        "area": area_dari(addr),
        "venue": {"name": venue, "address": ", ".join(x for x in [addr.get("streetAddress", ""), area_dari(addr)] if x)},
        "category": kategori_dari(judul, venue),
        "description": deskripsi,
        "organizer": "Megatix",
        "url": u,
        "image": img,
        "is_free": gratis,
        "price_note": "Gratis" if gratis else (f"Rp{int(float(harga)):,}".replace(",", ".") if harga else "Cek harga"),
        "source": "megatix",
    }

def kunci(t): return re.sub(r"[^a-z0-9]+", "", (t or "").lower())[:40]

def main():
    tulis = "--tulis" in sys.argv
    urls = re.findall(r"<loc>(.*?)</loc>", get(SITEMAP))
    urls = [u for u in urls if "/events/" in u]
    with ThreadPoolExecutor(max_workers=12) as ex:
        hasil = [r for r in ex.map(ambil, urls) if r]
    unik, terlihat = [], set()
    for e in sorted(hasil, key=lambda x: x["start_datetime"]):
        k = (kunci(e["title"]), e["start_datetime"][:10])
        if k in terlihat:
            continue
        terlihat.add(k)
        unik.append(e)
    hasil = unik
    print(f"setelah dedupe judul+tanggal: {len(hasil)}")
    print(f"sitemap {len(urls)} · jakarta upcoming {len(hasil)}")

    lama = json.load(open(EXTRA)) if __import__("os").path.exists(EXTRA) else []
    manual = [e for e in lama if e.get("source") != "megatix"]
    ada = {kunci(e.get("title")) for e in manual}
    baru = [e for e in hasil if kunci(e["title"]) not in ada]
    gabung = manual + baru
    gabung.sort(key=lambda x: x.get("start_datetime") or "")
    print(f"manual {len(manual)} · megatix baru {len(baru)} · total {len(gabung)}")
    for e in baru[:12]:
        print("  +", e["start_datetime"][:10], "|", e["title"][:46], "|", e["category"][0], "|", e["price_note"])
    if tulis:
        json.dump(gabung, open(EXTRA, "w"), ensure_ascii=False, indent=1)
        print("ditulis:", EXTRA)

if __name__ == "__main__":
    main()
