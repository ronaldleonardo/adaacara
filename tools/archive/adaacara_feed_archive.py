#!/usr/bin/env python3
"""Arsip feed AdaAcara (P59).

Masalah: `/e/<slug>/` hanya dibangun dari event yang ADA di feed Atlas. Kalau Atlas
berhenti mengirim satu event (dihapus, diganti, atau jendelanya habis lebih dari 7 hari),
halaman yang sudah live dan mungkin sudah diindeks mendadak 404 tanpa Google sempat
membaca noindex.

Catatan: event yang cuma "lewat" tapi masih dikirim feed sudah ditangani P58 (halaman
arsip 7 hari). Script ini menangani kasus yang lebih buruk: event HILANG dari feed.

Cara kerja:
  1. `src/lib/events.ts` menulis feed lengkap hasil build ke `<site>/.feed-live.json`.
  2. Script ini (dipanggil adaacara_rebuild.sh SETELAH build sukses, saat dist/ masih
     versi live sebelumnya) mencatat tiap event beserta bukti apakah URL-nya benar-benar
     pernah punya halaman (`dist/e/<slug>.html`).
  3. Build berikutnya membaca `.feed-archive.json` lewat `arsipHilang()` di
     src/lib/events.ts: event yang punya bukti halaman tapi sudah tidak ada di feed
     dibangun ulang sebagai arsip 200 + noindex selama HARI hari.

Hanya halaman yang PERNAH live yang disimpan, jadi arsip tidak pernah menghidupkan
alamat baru. File ditaruh di root situs (bukan src/ atau public/) karena rebuild.sh
memakai `find src public ... -newer dist/index.html` untuk memutuskan rebuild.
"""
import json
import os
import re
import sys
import tempfile
from datetime import datetime, timedelta, timezone

FEED = sys.argv[1] if len(sys.argv) > 1 else '/root/adaacara/.feed-live.json'
SITE = sys.argv[2] if len(sys.argv) > 2 else '/root/adaacara'
ARSIP = os.path.join(SITE, '.feed-archive.json')
HARI = 14          # umur catatan sebelum dibuang (sama dengan HARI_HILANG di events.ts)
MAX_ENTRIES = 3000  # batas atas pengaman; feed penuh ~1.100 event, bukan target


def slug_of(slug):
    s = str(slug or '').strip().lower()
    s = re.sub(r'[^a-z0-9-]+', '-', s)
    return re.sub(r'-+', '-', s).strip('-')


def halaman_live(slug):
    return os.path.isfile(os.path.join(SITE, 'dist', 'e', slug + '.html'))


def load_arsip():
    try:
        with open(ARSIP, encoding='utf-8') as f:
            d = json.load(f)
        if isinstance(d.get('entries'), dict):
            return d['entries']
    except Exception:
        pass
    return {}


def main():
    try:
        with open(FEED, encoding='utf-8') as f:
            feed = json.load(f)
    except Exception as e:
        print(f'[arsip-feed] {FEED} tidak terbaca ({e}), arsip tidak diubah')
        return 1
    if not isinstance(feed, list) or not feed:
        print('[arsip-feed] feed kosong, arsip tidak diubah')
        return 1

    now_dt = datetime.now(timezone.utc)
    now = now_dt.isoformat(timespec='seconds')
    batas = (now_dt - timedelta(days=HARI)).timestamp()
    entries = load_arsip()

    baru = 0
    live = 0
    for ev in feed:
        if not isinstance(ev, dict):
            continue
        slug = slug_of(ev.get('slug'))
        if not slug:
            continue
        # Bukti URL ini benar-benar live di build sebelumnya. Event yang halamannya
        # tidak dibangun (lewat, dibatalkan, tipis) tidak boleh dihidupkan kembali.
        if not halaman_live(slug):
            continue
        live += 1
        lama = entries.get(slug) or {}
        entries[slug] = {
            'first': lama.get('first') or now,
            'last': now,
            'page': slug,
            'event': ev,
        }
        if not lama:
            baru += 1

    bersih = {}
    for slug, ent in entries.items():
        try:
            ts = datetime.fromisoformat(str(ent.get('last')).replace('Z', '+00:00')).timestamp()
        except Exception:
            continue
        if ts >= batas and ent.get('page') and isinstance(ent.get('event'), dict):
            bersih[slug] = ent
    if len(bersih) > MAX_ENTRIES:
        urut = sorted(bersih.items(), key=lambda kv: str(kv[1].get('last') or ''), reverse=True)
        bersih = dict(urut[:MAX_ENTRIES])

    kandidat = [s for s in bersih if not halaman_live(s)]
    isi = {'updated': now, 'hari': HARI, 'entries': bersih}
    teks = json.dumps(isi, ensure_ascii=False, separators=(',', ':'))

    sebelumnya = ''
    try:
        with open(ARSIP, encoding='utf-8') as f:
            sebelumnya = f.read().strip()
    except Exception:
        pass
    if teks != sebelumnya:
        fd, tmp = tempfile.mkstemp(dir=SITE, prefix='.feed-archive.')
        with os.fdopen(fd, 'w', encoding='utf-8') as f:
            f.write(teks)
        os.replace(tmp, ARSIP)
        status = 'ditulis'
    else:
        status = 'tidak berubah'
    print(
        f'[arsip-feed] feed {len(feed)}, {live} halaman live, {len(bersih)} catatan '
        f'({baru} baru), {len(kandidat)} kandidat arsip, {status}'
    )
    return 0


if __name__ == '__main__':
    sys.exit(main())
