// Indeks pencarian. Dibuat sekali saat build, dipakai /cari/ di browser.
// Cuma field yang dibutuhkan untuk cari + tampil ringkas, bukan payload penuh.
//
// P66: urutan dan label di sini ikut P62/P64/P65. Dulu daftarnya sortByDate, jadi /cari/
// dibuka 168 baris pass/tiket (spa pass, beach club, yacht tour) yang tanggal MULAINYA
// jatuh berbulan-bulan lalu, sementara hitungannya bilang "acara mendatang". Sekarang
// acara bertanggal dulu (urut sesi), pass yang sedang berjalan di bawahnya dengan
// penanda `r` + tanggal berlaku `e`, supaya barisnya bisa ditulis "Berlaku terus, s.d. X".
import { fetchEvents, pageEvents, pisahBerlakuTerus, rentangAcara, priceInfo } from '../../lib/events';

export async function GET() {
  // Samakan dengan halaman yang benar-benar dibangun: belum lewat, tanpa dobel.
  const now = new Date();
  const { jadwal, berlakuTerus } = pisahBerlakuTerus(pageEvents(await fetchEvents()), now);

  const ringkas = (e: (typeof jadwal)[number], pass: boolean) => {
    const r = rentangAcara(e.start_datetime, e.end_datetime, !!e.rentang_nyata);
    return {
      s: e.slug,
      t: e.title,
      v: e.venue?.name || '',
      c: e.city,
      k: e.category.join(','),
      d: e.start_datetime,
      // Akhir yang dipakai tampilan: masa berlaku untuk pass, sesi selesai untuk acara biasa.
      e: r.jendela ? r.berlakuSampai : r.selesai || e.start_datetime,
      // P79: label harga dari priceInfo(), bukan e.price.label. price.label tidak ada di
      // model EventItem, jadi seluruh 949 baris keluar dengan p kosong: /cari/ tidak pernah
      // menampilkan harga dan kueri "gratis" tidak bisa menemukan tiket gratis.
      p: priceInfo(e).label,
      f: e.is_free ? 1 : 0,
      // r = tiket/pass berjendela panjang yang sudah berjalan (label "Berlaku terus").
      ...(pass ? { r: 1 } : {}),
    };
  };

  const rows = [
    ...jadwal.map((e) => ringkas(e, false)),
    ...berlakuTerus.map((e) => ringkas(e, true)),
  ];

  return new Response(JSON.stringify(rows), {
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'public, max-age=3600',
    },
  });
}
