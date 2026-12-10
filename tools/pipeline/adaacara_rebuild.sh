#!/usr/bin/env bash
# Rebuild harian frontend AdaAcara (Astro SSG) dari data backend Atlas, lalu restart service.
# Dipakai cron Hermes (no_agent): output sengaja sepi.
#   - nggak ada perubahan data  -> diam total
#   - data berubah / rebuild    -> 1 baris ringkasan
#   - gagal                     -> pesan error + situs dikembalikan ke versi sebelumnya
#
# Build ditaruh di .dist-new dulu, baru ditukar ke dist dalam hitungan milidetik
# (dulu pakai `rm -rf dist` -> ada jendela beberapa detik dist ilang; itu bisa bikin
#  crawler/Google kena 404 saat fetch sitemap).
set -uo pipefail

SITE_DIR=/root/adaacara

# Lock: cron rebuild (tiap jam) dan cron agent (tiap 15 menit) bisa jalan bareng.
# Tanpa ini dua build nulis ke .dist-new yang sama -> dist rusak.
exec 9>"$SITE_DIR/.rebuild.lock"
if ! flock -n 9; then
  echo "[AdaAcara] rebuild lain masih jalan, siklus ini dilewati."
  exit 0
fi

API_BASE=${ADAACARA_API_BASE:-http://192.168.18.4:8100}
API="$API_BASE/v1/events"
STATE="$SITE_DIR/.backend-snapshot"
SNAP=/tmp/adaacara-backend.json
LOG=/var/log/adaacara-rebuild.log
SERVICE=adaacara.service
PORT=8086
OUT="$SITE_DIR/.dist-new"
NOW=$(date '+%Y-%m-%d %H:%M %Z')

cd "$SITE_DIR" || { echo "[AdaAcara] folder $SITE_DIR nggak ada"; exit 1; }

# 1. Ambil data backend dulu. Kalau backend mati atau balikin 0 event, JANGAN rebuild:
#    situs live jangan sampai ketimpa versi kosong.
if ! curl -s -m 20 "$API" -o "$SNAP"; then
  echo "[AdaAcara] $NOW: backend $API nggak bisa diakses. Rebuild dibatalin, situs live dibiarkan apa adanya."
  exit 1
fi

COUNT=$(python3 -c 'import json,sys; d=json.load(open(sys.argv[1])); print(len(d.get("data") or []))' "$SNAP" 2>/dev/null)
if [ -z "${COUNT:-}" ] || [ "$COUNT" -eq 0 ]; then
  echo "[AdaAcara] $NOW: backend balikin 0 event / respons rusak. Rebuild dibatalin biar situs nggak jadi kosong."
  exit 1
fi

PREV_COUNT=$(sed -n '2p' "$STATE" 2>/dev/null | tr -d ' \n')
if [ -n "${PREV_COUNT:-}" ] && [ "${PREV_COUNT:-0}" -gt 0 ]; then
  MIN_COUNT=$(( PREV_COUNT * 60 / 100 ))
  if [ "${COUNT:-0}" -lt "$MIN_COUNT" ]; then
    echo "[AdaAcara] $NOW: backend cuma balikin $COUNT event (terakhir $PREV_COUNT, minimal $MIN_COUNT). Rebuild dibatalin, situs tetap versi sebelumnya."
    exit 1
  fi
fi

HASH=$(python3 -c '
import hashlib, json, sys
d = json.load(open(sys.argv[1]))
ev = sorted(d.get("data") or [], key=lambda e: str(e.get("id", "")))
# Hash isi event-nya saja: generated_at/next_cursor berubah tiap request, jangan ikut dihitung.
print(hashlib.sha256(json.dumps(ev, sort_keys=True, ensure_ascii=False).encode()).hexdigest())
' "$SNAP")
PREV=$(head -1 "$STATE" 2>/dev/null | tr -d ' \n')
[ -n "$PREV" ] || PREV=none

# 2. Perlu rebuild kalau data backend berubah, dist belum ada, atau source frontend lebih baru dari dist.
SRC_NEWER=$(find src public astro.config.mjs package.json -newer dist/index.html 2>/dev/null | head -1)

# Poster yang belum dicache lokal (P32): sejak katalog Megatix masuk, /v1/events
# berisi 1000+ acara, jauh di atas 200 yang dulu diunduh script gambar. Unduhan
# dibatasi per run supaya build nggak lewat timeout, jadi selama masih ada sisa
# rebuild harus tetap jalan walau data backend nggak berubah - backfill-nya
# nyicil sendiri tiap jam sampai habis, lalu balik diam.
IMG_PENDING=$(python3 -c 'import json,sys;print(int(json.load(open(sys.argv[1])).get("pending") or 0))' "$SITE_DIR/public/data/img-state.json" 2>/dev/null || echo 0)
[ -n "${IMG_PENDING:-}" ] || IMG_PENDING=0

REASON=""
if [ "$HASH" != "$PREV" ]; then
  REASON="data backend berubah"
elif [ ! -f dist/index.html ]; then
  REASON="dist belum ada"
elif [ "${IMG_PENDING:-0}" -gt 0 ]; then
  REASON="backfill poster ($IMG_PENDING sisa)"
elif [ -n "$SRC_NEWER" ]; then
  REASON="source frontend diubah"
else
  # Halaman /jakarta/hari-ini/, /besok/, /akhir-pekan/ isinya ikut tanggal build.
  # Kalau data backend nggak berubah, tanpa cek ini halaman tanggal bisa basi berhari-hari.
  TODAY_JKT=$(TZ=Asia/Jakarta date +%F)
  PREV_DAY=$(sed -n '3p' "$STATE" 2>/dev/null | tr -d ' \n')
  if [ "$TODAY_JKT" != "${PREV_DAY:-}" ]; then
    REASON="tanggal ganti ($TODAY_JKT)"
  else
    exit 0
  fi
fi

echo "[AdaAcara] $NOW: rebuild ($REASON)" >> "$LOG"

# 2b. Poster acara: foto asli dari sumber 240-330 KB. Kalau dipasang apa adanya,
#     satu homepage bisa 8-13 MB dan itu nggak masuk akal buat kuota HP.
#     Script ini bikin WebP 640px (~25 KB) sekali, lalu di-cache; build
#     berikutnya cuma lewatin file yang sudah ada.
timeout 300 node scripts/adaacara_img.mjs >> "$LOG" 2>&1 || echo "[AdaAcara] pipeline gambar gagal, lanjut pakai URL asli."

# 3. Build ke folder terpisah. Situs live belum tersentuh sama sekali di tahap ini.
rm -rf "$OUT"
if ! npm run build -- --outDir .dist-new >> "$LOG" 2>&1; then
  rm -rf "$OUT"
  echo "[AdaAcara] $NOW: BUILD GAGAL. Situs live nggak disentuh, masih versi sebelumnya."
  tail -n 5 "$LOG"
  exit 1
fi

# 3b. Arsip feed (P59), setelah build sukses dan SEBELUM dist ditukar: .feed-live.json
#     berisi feed build ini, sementara dist/ masih versi live sebelumnya, jadi script bisa
#     membuktikan URL mana yang benar-benar punya halaman. Tanpa catatan ini, event yang
#     berhenti dikirim Atlas cuma 404 tanpa noindex lebih dulu.
python3 /root/tools/adaacara_feed_archive.py "$SITE_DIR/.feed-live.json" "$SITE_DIR" >> "$LOG" 2>&1 || echo "[AdaAcara] arsip feed gagal, halaman yang hilang tetap tidak dibangun."

# Alias /sitemap.xml -> sitemap-index.xml. Google, Bing, dan Atlas semua nyari "sitemap.xml";
# Astro cuma bikin sitemap-index.xml. Tanpa ini /sitemap.xml 404.
if [ -f "$OUT/sitemap-index.xml" ]; then cp "$OUT/sitemap-index.xml" "$OUT/sitemap.xml"; fi

# Buang dari sitemap halaman yang kita sendiri kasih noindex. Daftar sitemap =
# "tolong indeks"; halaman noindex = "jangan indeks". Dua sinyal bertentangan,
# dan Google pegang yang noindex - jadi URL-nya cuma jadi sampah di laporan.
python3 /root/tools/sitemap_prune.py "$OUT" >> "$LOG" 2>&1 || echo "[AdaAcara] prune sitemap gagal, lanjut apa adanya."

# lastmod dari data, bukan jam build. Tanpa ini 109 dari 149 URL mengaku berubah
# setiap rebuild, dan sinyal lastmod ke Google jadi sampah (lihat P22).
python3 /root/tools/adaacara_lastmod.py "$OUT" >> "$LOG" 2>&1 || echo "[AdaAcara] lastmod sitemap gagal, lanjut apa adanya."

# 4. Cek hasil build sebelum dinaikkan. Catatan: sitemap XML ditulis satu baris,
#    jadi hitung pakai grep -o (bukan grep -c yang ngitung baris).
LOCS=$(grep -o '<loc>' "$OUT/sitemap-0.xml" 2>/dev/null | wc -l | tr -d ' ')
CARDS=$(grep -o 'event-title">' "$OUT/index.html" 2>/dev/null | wc -l | tr -d ' ')
if [ "$LOCS" -lt 3 ] || [ "$CARDS" -lt 1 ]; then
  rm -rf "$OUT"
  echo "[AdaAcara] $NOW: hasil build mencurigakan (sitemap $LOCS URL, kartu $CARDS). Situs live nggak disentuh."
  exit 1
fi

# 5. Tukar folder: hitungan milidetik, jadi nggak ada jendela situs kosong.
rm -rf dist.prev
if [ -d dist ]; then mv dist dist.prev; fi
mv "$OUT" dist

systemctl restart "$SERVICE"

# Tunggu service benar-benar siap, jangan asal tidur 3 detik. Astro preview butuh
# ~4 detik dari "Started" sampai dengar port; dengan sleep 3 health check keburu
# jalan dan deploy yang SEBENARNYA SUKSES dilaporkan gagal (itu bikin siklus
# berikutnya sempat `git checkout` dan membuang pekerjaan yang sudah live).
HOME_CODE=000
for _ in $(seq 1 40); do
  HOME_CODE=$(curl -s -o /dev/null -w '%{http_code}' -m 5 "http://127.0.0.1:$PORT/")
  [ "$HOME_CODE" = "200" ] && break
  sleep 1
done

HOME_CODE=$(curl -s -o /dev/null -w '%{http_code}' -m 15 "http://127.0.0.1:$PORT/")
EAST_CODE=$(curl -s -o /dev/null -w '%{http_code}' -m 15 "http://127.0.0.1:$PORT/jakarta/")
SM_CODE=$(curl -s -o /dev/null -w '%{http_code}' -m 15 "http://127.0.0.1:$PORT/sitemap-index.xml")
if [ "$HOME_CODE" != "200" ] || [ "$EAST_CODE" != "200" ] || [ "$SM_CODE" != "200" ]; then
  echo "[AdaAcara] $NOW: deploy naik tapi health check gagal (home $HOME_CODE, /jakarta/ $EAST_CODE, sitemap $SM_CODE). Cek: systemctl status $SERVICE"
  exit 1
fi

printf '%s\n%s\n%s\n' "$HASH" "$COUNT" "$(TZ=Asia/Jakarta date +%F)" > "$STATE"
rm -rf dist.prev
echo "[AdaAcara] rebuild OK ($REASON). Backend: $COUNT event, homepage: $CARDS kartu, sitemap: $LOCS URL. https://adaacara.id/"
