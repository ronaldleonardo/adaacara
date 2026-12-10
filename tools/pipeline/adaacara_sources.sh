#!/bin/bash
# Ambil sumber acara lalu rebuild AdaAcara.
# Dijalankan cron mingguan: Megatix (sitemap + JSON-LD) dan Google Events (SerpAPI).
set -u
LOG=/root/.hermes/logs/adaacara-sources.log
mkdir -p /root/.hermes/logs
{
  echo "=== $(date -u '+%Y-%m-%d %H:%M UTC') mulai"
  cd /root/tools || exit 1

  echo "--- megatix"
  timeout 1500 python3 megatix_jakarta.py --tulis 2>&1 | tail -4

  echo "--- google events"
  timeout 1500 python3 gserp_events.py --tulis --maks 30 2>&1 | tail -4

  echo "--- poster dari halaman sumber (og:image)"
  timeout 900 python3 aa_img_backfill.py 2>&1 | tail -3
  ( cd /root/adaacara && timeout 600 node scripts/aa_backfill_img.mjs 2>&1 | tail -3 )

  echo "--- rebuild"
  bash /root/.hermes/scripts/adaacara_rebuild.sh 2>&1 | tail -2
  echo "=== selesai $(date -u '+%H:%M UTC')"
} >> "$LOG" 2>&1
