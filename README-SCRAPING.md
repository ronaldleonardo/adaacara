# Cara AdaAcara mengambil data acara

Repo ini isinya kode dan cara ambil data. Poster, feed hasil scrape, dan state
gambar tidak ikut di-commit karena ukurannya ratusan MB dan bisa dibuat ulang.

## Sumber data

1. **Atlas API** (`http://192.168.18.4:8100/v1/events`), sumber utama. Semua acara
   masuk lewat sini, frontend hanya membaca. Kalau API mati, build memakai
   snapshot terakhir, bukan data karangan.
2. **Megatix** (`tools/scrape/megatix_jakarta.py`). Sitemap acara dibaca, tiap
   halaman diambil, lalu JSON-LD `Event` diurai: nama, tanggal mulai dan selesai,
   venue, kota, harga, gambar.
3. **Google Events lewat SerpAPI** (`tools/scrape/gserp_events.py`). Kueri
   "acara <kategori> <kota> <bulan>" untuk 16 kueri. Hasilnya tidak langsung
   dipercaya: link resmi dicari dulu lewat Bing, halaman itu harus menyebut nama
   acara dan tanggalnya. Kalau tidak cocok, acara dibuang.
4. **Situs promotor** untuk acara yang tidak ada di agregator, misalnya
   ancol.com, duniapfantasi.co.id, aulasimfoniajakarta.com. Masuk manual lewat
   `tools/curate/aa_tambah_acara.py` setelah halaman resminya dibuka dan dicek.
5. **Poster cadangan** (`tools/scrape/aa_img_backfill.py`). Untuk acara yang cuma
   dapat sampul generik dari Atlas, `og:image` halaman sumber diambil, disaring
   dari logo dan gambar fallback, lalu disimpan lokal.

## Aturan yang tidak boleh dilanggar

- **Satu sumber kebenaran**: backend Atlas. Frontend tidak menambah atau
  mengarang acara sendiri. Tambahan manual hanya lewat `extra-events.json` dan
  wajib punya URL resmi.
- **Verifikasi sebelum masuk**: halaman sumber harus menyebut acara itu. Lebih
  baik kosong daripada salah.
- **Acara uji coba dibuang** di loader: judul yang memuat TESTING, CONTOH,
  dummy, demo tidak pernah tampil.
- **Tidak menyimpan kredensial** di repo. Kunci SerpAPI dibaca dari env
  `SERPAPI_API_KEY`.

## Alur harian dan mingguan

```
tools/pipeline/adaacara_sources.sh   # Senin 03.00: Megatix, Google Events,
                                     # poster og:image, lalu rebuild
tools/pipeline/adaacara_rebuild.sh   # rebuild, prune halaman noindex, sitemap
tools/archive/adaacara_feed_archive.py  # simpan acara yang hilang dari feed,
                                        # dibangun ulang sebagai arsip noindex
```

`adaacara_rebuild.sh` memakai `flock` supaya dua rebuild tidak tabrakan, dan
gagal dengan aman: kalau build error, `dist` lama tidak ditimpa.

## Yang tidak ada di repo

- `public/img/ev/` poster hasil unduhan, 157 MB
- `public/data/img-map.json`, `img-slug.json`, `img-state.json`, `gen-covers.json`
- `public/data/events.json` feed hasil build
- `dist/` hasil build, `.404.log` log runtime

Semua itu dibuat ulang oleh pipeline. Kalau mau deploy dari nol: jalankan
`npm install`, siapkan Atlas API (atau snapshot `public/data/`), lalu
`tools/pipeline/adaacara_rebuild.sh`.

## Menjalankan scraper

```bash
python3 tools/scrape/megatix_jakarta.py --tulis
SERPAPI_API_KEY=... python3 tools/scrape/gserp_events.py --tulis --maks 20
python3 tools/scrape/aa_img_backfill.py
python3 tools/archive/adaacara_feed_archive.py
bash tools/pipeline/adaacara_rebuild.sh
```

Semua skrip memakai path absolut `/root/adaacara` dan `/root/tools`. Kalau
dipindah ke mesin lain, sesuaikan konstanta di bagian atas tiap file.

## Membuang halaman basi (wajib setelah build)

Astro menulis ulang halaman yang masih ada, tapi tidak pernah menghapus file
dari build sebelumnya. Akibatnya acara yang sudah dihapus atau diganti Atlas
tetap bisa dibuka dengan tanggal lama. Pada 12 Des 2026 ada 621 halaman seperti
itu, termasuk halaman sirkus berslug lama yang menulis jam 10.00.

`scripts/aa_prune.mjs` dijalankan otomatis oleh `adaacara_rebuild.sh` setelah
`dist` ditukar. Aturannya: `dist/e` hanya boleh berisi slug yang ada di
`/v1/sitemap` Atlas plus `public/data/extra-events.json`. Kalau sitemap gagal
diambil atau jumlah slug valid di bawah 200, skrip tidak menghapus apa pun.

URL lama tidak dibuang percuma:

1. `dist/data/redirects.json` (disalin dari `/v1/redirects` Atlas) dipakai
   `serve.mjs` untuk 301 ke halaman pengganti.
2. Kalau tidak ada di peta itu, `serve.mjs` mencocokkan varian slug (akhiran
   nomor, tanggal, atau jam).
3. Kalau tetap tidak ketemu, pengunjung diantar ke `/cari/?q=<judul>&lewat=1`.

Acara yang rentangnya memang berminggu-minggu (sirkus, pameran) didaftarkan di
`public/data/rentang-nyata.json`. Tanpa itu, aturan "lebih dari 7 hari berarti
masa berlaku tiket" memotong JSON-LD jadi satu sesi dan halaman menulis satu
tanggal saja.
