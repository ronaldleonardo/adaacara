"""Scan bazar Jakarta di Google, sekali jalan.

Tujuan: bazar kecil sering cuma diumumkan lewat Instagram dan tidak pernah masuk
agregator tiket. Skrip ini mencari "bazaar jakarta <bulan>" plus nama penyelenggara
yang sudah dikenal, lalu menulis kandidat ke .bazaar-candidates.json. Yang
memutuskan masuk katalog tetap manusia atau agent cron, karena tanggal dan harga
harus dicek ke sumbernya.

Jalankan: python3 /root/adaacara/tools/scrape/aa_bazaar_scan.py
"""
import json
import os
import re
import sys
import urllib.parse
import urllib.request
from datetime import datetime, timedelta, timezone

WIB = timezone(timedelta(hours=7))
WATCH = "/root/adaacara/tools/curate/bazaar_watch.json"
KELUAR = "/root/adaacara/.bazaar-candidates.json"
FEED = "/root/adaacara/.feed-live.json"
ENV = "/root/.hermes/.env"

BULAN = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli",
         "Agustus", "September", "Oktober", "November", "Desember"]

UA = {"User-Agent": "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 "
                   "(KHTML, like Gecko) Chrome/131.0 Safari/537.36"}


def kunci_api():
    k = os.environ.get("SERPAPI_API_KEY", "").strip()
    if k:
        return k
    if os.path.exists(ENV):
        for baris in open(ENV, errors="ignore"):
            if baris.startswith("SERPAPI_API_KEY"):
                return baris.split("=", 1)[1].strip().strip('"').strip("'")
    return ""


def serp(q, key, num=10):
    url = ("https://serpapi.com/search.json?engine=google&hl=id&gl=id&num=%d&api_key=%s&q=%s"
           % (num, key, urllib.parse.quote(q)))
    try:
        with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=45) as r:
            return json.loads(r.read().decode("utf-8", "ignore"))
    except Exception as e:
        print("  gagal:", q, "|", str(e)[:70], file=sys.stderr)
        return {}


def main():
    key = kunci_api()
    if not key:
        print("SERPAPI_API_KEY tidak ada. Scan dilewati.")
        return 1

    watch = json.load(open(WATCH))
    sekarang = datetime.now(WIB)
    nanti = sekarang + timedelta(days=31)
    kueri = []
    for t in watch.get("kueri_tetap", []):
        kueri.append(t.format(bulan=BULAN[sekarang.month - 1], tahun=sekarang.year))
        kueri.append(t.format(bulan=BULAN[nanti.month - 1], tahun=nanti.year))
    for b in watch.get("brands", []):
        kueri.append("%s bazaar jakarta 2026 2027" % b["nama"])
    # buang duplikat, jaga urutan
    kueri = list(dict.fromkeys(kueri))

    feed = []
    if os.path.exists(FEED):
        feed = json.load(open(FEED))
    judul_feed = [(e.get("title") or "").lower() for e in feed]

    hasil = []
    handles = {}
    for q in kueri:
        d = serp(q, key)
        for item in (d.get("organic_results") or [])[:10]:
            judul = (item.get("title") or "").strip()
            cuplikan = (item.get("snippet") or "").strip()
            tautan = item.get("link") or ""
            if not judul:
                continue
            teks = (judul + " " + cuplikan).lower()
            pola = r"bazaar|bazar|market|pop ?up|fair|festival"
            if "konser" in q.lower():
                pola += r"|konser|concert|world tour|live in jakarta"
            if not re.search(pola, teks):
                continue
            # nama brand yang muncul di hasil, buat memperluas pantauan
            for m in re.findall(r"instagram\.com/([A-Za-z0-9_.]+)", tautan):
                if m.lower() not in ("p", "reel", "explore", "stories"):
                    handles[m.lower()] = judul[:80]
            sudah = any(judul.lower()[:25] and judul.lower()[:25] in j for j in judul_feed)
            hasil.append({
                "kueri": q,
                "judul": judul,
                "cuplikan": cuplikan[:280],
                "tautan": tautan,
                "tanggal_terbit": item.get("date", ""),
                "kemungkinan_sudah_ada": sudah,
            })

    # dedupe berdasarkan tautan
    unik = {}
    for h in hasil:
        kunci = h["tautan"] or h["judul"]
        if kunci not in unik:
            unik[kunci] = h
    hasil = list(unik.values())

    json.dump({"dipindai": sekarang.isoformat(), "kueri": kueri,
               "hasil": hasil, "handle_baru": handles},
              open(KELUAR, "w"), ensure_ascii=False, indent=1)

    print("Scan bazar %s: %d kueri, %d hasil unik" % (sekarang.strftime("%d %b %Y"), len(kueri), len(hasil)))
    baru = [h for h in hasil if not h["kemungkinan_sudah_ada"]]
    print("Belum ada di katalog: %d" % len(baru))
    for h in baru[:18]:
        print("- %s | %s | %s" % (h["judul"][:72], h["tanggal_terbit"] or "tanpa tanggal", h["tautan"][:90]))
        if h["cuplikan"]:
            print("   %s" % h["cuplikan"][:150])
    if handles:
        print("Handle Instagram baru:", ", ".join(sorted(handles)[:12]))
    print("Detail: %s" % KELUAR)
    return 0


if __name__ == "__main__":
    sys.exit(main())
