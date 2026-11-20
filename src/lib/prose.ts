// Pemformat deskripsi acara.
//
// Masalahnya: deskripsi dari sumber SUDAH punya baris baru, tapi dulu dirender
// sebagai satu string di dalam satu <p>, jadi semua baris menempel jadi satu
// paragraf panjang. Orang malah nggak bisa baca jadwal, harga, atau alamatnya.
//
// Aturan di sini sengaja konservatif: salah menebak "ini judul bagian" bikin
// teks aneh, sedangkan salah menebak "ini paragraf" cuma bikin teks biasa.
// Jadi heading hanya dipakai kalau bentuknya memang jelas.

export type Blok = { tipe: 'h' | 'p' | 'li' | 'hr' | 'tag' | 'info'; teks: string };

const BULLET = /^(?:[-•*·▪◦]|\d{1,2}[.)])\s+/;
const LABEL = /^(tanggal|waktu|jam|hari|lokasi|tempat|venue|alamat|harga|tiket|price|date|time|location|tickets?|dress ?code)\s*[:：-]\s*/i;
const TAG_ONLY = /^(?:#\w+\s*)+$/;

export function blokProsa(mentah: string): Blok[] {
  const teks = String(mentah || '').replace(/\r/g, '').trim();
  if (!teks) return [];

  const baris = teks
    .split('\n')
    .map((b) => b.trim())
    .filter((b) => b.length > 0);

  // Baris pendek tanpa titik penutup biasanya info acara: tanggal, jam, venue.
  // Kalau berurutan, digabung jadi satu blok biar nggak pecah-pecah.
  const pendekInfo = (b: string) =>
    b.length <= 60 && !/[.!?]$/.test(b) && !BULLET.test(b) && !LABEL.test(b) && !/^[-–—_=]{2,}/.test(b);

  const hasil: Blok[] = [];
  for (let i = 0; i < baris.length; i++) {
    const b = baris[i];
    const berikut = baris[i + 1] || '';

    if (pendekInfo(b) && pendekInfo(berikut)) {
      const kumpulan = [b];
      let j = i + 1;
      while (j < baris.length && pendekInfo(baris[j])) {
        kumpulan.push(baris[j]);
        j += 1;
      }
      // Gabung cuma kalau memang kumpulan info (2-4 baris), bukan paragraf panjang.
      if (kumpulan.length <= 4) {
        hasil.push({ tipe: 'info', teks: kumpulan.join('\n') });
        i = j - 1;
        continue;
      }
    }

    // Pemisah bagian: "--" sendirian, atau "-- Judul Bagian" di baris yang sama.
    const pemisah = b.match(/^[-–—_=]{2,}\s*(.*)$/);
    if (pemisah) {
      const sisa = pemisah[1].trim();
      if (!sisa) {
        hasil.push({ tipe: 'hr', teks: '' });
      } else {
        hasil.push({ tipe: 'h', teks: sisa.replace(/:$/, '') });
      }
      continue;
    }

    if (TAG_ONLY.test(b)) {
      hasil.push({ tipe: 'tag', teks: b });
      continue;
    }

    const label = b.match(LABEL);
    if (label) {
      // "Tanggal: 28 November 2026" -> butir dengan label tebal.
      hasil.push({ tipe: 'li', teks: `${label[1]}: ${b.slice(label[0].length).trim()}` });
      continue;
    }

    if (BULLET.test(b)) {
      hasil.push({ tipe: 'li', teks: b.replace(BULLET, '').trim() });
      continue;
    }

    // Heading: pendek, tanpa titik penutup, dan baris berikutnya kalimat utuh.
    // Contoh yang tertangkap: "Celebrating Christmas, Sharing Joy".
    // Contoh yang TIDAK tertangkap (biar aman): "Saturday, 28 November 2026",
    // karena baris setelahnya juga pendek tanpa titik.
    const pendek = b.length <= 70;
    const tanpaTitik = !/[.!?]$/.test(b);
    const berikutKalimat = /[.!?]$/.test(berikut);
    const hurufBesar = b === b.toUpperCase() && /[A-Z]{3,}/.test(b);
    const akhiranTitikDua = b.endsWith(':');

    if ((pendek && tanpaTitik && berikutKalimat) || hurufBesar || akhiranTitikDua) {
      hasil.push({ tipe: 'h', teks: b.replace(/:$/, '') });
      continue;
    }

    hasil.push({ tipe: 'p', teks: b });
  }

  // Buang garis pemisah di ujung, nggak ada gunanya.
  while (hasil.length && hasil[0].tipe === 'hr') hasil.shift();
  while (hasil.length && hasil[hasil.length - 1].tipe === 'hr') hasil.pop();
  return hasil;
}
