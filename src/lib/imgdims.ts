// P74: dimensi asli poster, dibaca langsung dari berkas WebP lokal saat build.
//
// Kenapa perlu: <img class="event-image"> di halaman detail dulu dirender tanpa
// width/height, jadi sebelum posternya tiba elemen itu setinggi 0 dan seluruh isi
// di bawahnya (judul, tanggal, harga) melompat turun 139-325 px begitu gambar masuk.
// Kalau atribut width/height ada, browser sudah tahu rasio poster dari awal dan
// memesan ruangnya. Visual akhir tidak berubah: CSS tetap `width: 100%`, tinggi
// dihitung dari rasio, `max-height: 460px` + `object-fit: contain` seperti sebelumnya.
import fs from 'node:fs';
import path from 'node:path';

type Dim = { w: number; h: number };
const cache = new Map<string, Dim | null>();

function parseWebp(buf: Buffer): Dim | null {
  if (buf.length < 30) return null;
  if (buf.toString('latin1', 0, 4) !== 'RIFF' || buf.toString('latin1', 8, 12) !== 'WEBP') return null;
  const fmt = buf.toString('latin1', 12, 16);
  if (fmt === 'VP8X') {
    const w = 1 + buf.readUIntLE(24, 3);
    const h = 1 + buf.readUIntLE(27, 3);
    return { w, h };
  }
  if (fmt === 'VP8 ') {
    const i = buf.indexOf(Buffer.from([0x9d, 0x01, 0x2a]), 20);
    if (i < 0) return null;
    const w = buf.readUInt16LE(i + 3) & 0x3fff;
    const h = buf.readUInt16LE(i + 5) & 0x3fff;
    return { w, h };
  }
  if (fmt === 'VP8L') {
    const bits = buf.readUIntLE(21, 4);
    return { w: (bits & 0x3fff) + 1, h: ((bits >>> 14) & 0x3fff) + 1 };
  }
  return null;
}

/** Dimensi poster lokal ("/img/ev/xxx.webp"); null kalau bukan aset lokal atau tak terbaca. */
export function dimensiGambar(src?: string): Dim | null {
  if (!src || !src.startsWith('/img/')) return null;
  const key = src.split('?')[0];
  if (cache.has(key)) return cache.get(key)!;
  let hasil: Dim | null = null;
  try {
    const buf = fs.readFileSync(path.join(process.cwd(), 'public', key));
    hasil = key.endsWith('.webp') ? parseWebp(buf) : null;
  } catch {
    hasil = null;
  }
  const akhir = hasil && hasil.w > 0 && hasil.h > 0 && hasil.w < 20000 && hasil.h < 20000 ? hasil : null;
  cache.set(key, akhir);
  return akhir;
}
