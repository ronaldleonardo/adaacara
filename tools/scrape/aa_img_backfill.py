#!/usr/bin/env python3
"""Cari poster asli untuk acara yang di feed cuma punya gambar fallback.

Masalahnya: Atlas mengirim /images/fallbacks/redesign/group-cover-*.webp untuk
acara yang sumbernya tidak punya poster, termasuk semua acara Meetup. Hasilnya
kartu acara tampil sebagai sampul generik, bukan poster acara.

Script ini membuka halaman sumber tiap acara, ambil og:image, saring yang masih
fallback/logo, lalu simpan daftar slug -> URL poster ke /tmp/aa_backfill.json
untuk dikonversi jadi WebP oleh scripts/aa_backfill_img.mjs.
"""
import json
import re
import urllib.request
import urllib.error

UA = ('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 '
      '(KHTML, like Gecko) Chrome/131.0 Safari/537.36')
API = 'http://192.168.18.4:8100/v1/events'
KELUAR = '/tmp/aa_backfill.json'

BUKAN_POSTER = re.compile(
    r'(fallbacks?/|/logo|logo[-_]|sprite|placeholder|avatar|favicon|\.svg($|\?))', re.I)


def semua_event():
    hasil, cursor = [], None
    for _ in range(20):
        u = f'{API}?limit=200' + (f'&cursor={urllib.parse.quote(cursor)}' if cursor else '')
        with urllib.request.urlopen(u, timeout=45) as r:
            j = json.load(r)
        data = j.get('data') or j.get('events') or []
        hasil.extend(data)
        if not j.get('has_more') or not j.get('next_cursor'):
            break
        cursor = j['next_cursor']
    return hasil


def og_image(u):
    req = urllib.request.Request(u, headers={'User-Agent': UA, 'Accept': 'text/html,application/xhtml+xml'})
    with urllib.request.urlopen(req, timeout=20) as r:
        h = r.read().decode('utf-8', 'ignore')
    for pat in (r'<meta[^>]+property=["\']og:image["\'][^>]+content=["\']([^"\']+)',
                r'<meta[^>]+content=["\']([^"\']+)["\'][^>]+property=["\']og:image',
                r'<meta[^>]+name=["\']twitter:image["\'][^>]+content=["\']([^"\']+)'):
        m = re.search(pat, h, re.I)
        if m:
            return m.group(1)
    return None


import urllib.parse  # noqa: E402  (dipakai semua_event)

if __name__ == '__main__':
    ev = semua_event()
    kand = [e for e in ev if not e.get('image') or '/fallbacks/' in (e.get('image') or '')]
    print(f'semua {len(ev)} | tanpa poster asli {len(kand)}')

    hasil, gagal, sampah = [], 0, 0
    for e in kand:
        u = (e.get('url') or '').strip()
        if not u.startswith('http'):
            continue
        try:
            og = og_image(u)
        except Exception:
            gagal += 1
            continue
        if not og or BUKAN_POSTER.search(og) or not og.startswith('http'):
            sampah += 1
            continue
        hasil.append({'slug': e['slug'], 'judul': e.get('title', '')[:80], 'og': og, 'sumber': u})

    with open(KELUAR, 'w', encoding='utf-8') as f:
        json.dump(hasil, f, ensure_ascii=False, indent=1)
    print(f'dapat poster {len(hasil)} | gagal buka {gagal} | tidak layak {sampah} -> {KELUAR}')
    for x in hasil[:10]:
        print(' ', x['slug'][:55], '->', x['og'][:70])
