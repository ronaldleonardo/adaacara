// Bikin set ikon dari public/favicon.svg: PNG berbagai ukuran + favicon.ico
// (ICO dibungkus manual dari PNG 32 dan 16, karena sharp tidak menulis ICO).
import fs from 'node:fs';
import sharp from 'sharp';

const SITE = '/root/adaacara/public';
const svg = fs.readFileSync(`${SITE}/favicon.svg`);

const ukuran = [
  [16, `${SITE}/favicon-16.png`],
  [32, `${SITE}/favicon-32.png`],
  [180, `${SITE}/apple-touch-icon.png`],
  [192, `${SITE}/brand-icon-192.png`],
  [512, `${SITE}/brand-icon-512.png`],
];
for (const [w, out] of ukuran) {
  await sharp(svg, { density: 384 }).resize(w, w).png({ compressionLevel: 9 }).toFile(out);
}

// ICO: header 6 byte + 16 byte per entri + data PNG.
const png32 = await sharp(svg, { density: 384 }).resize(32, 32).png().toBuffer();
const png16 = await sharp(svg, { density: 384 }).resize(16, 16).png().toBuffer();
const gambar = [png32, png16];
const head = Buffer.alloc(6);
head.writeUInt16LE(0, 0);
head.writeUInt16LE(1, 2);
head.writeUInt16LE(gambar.length, 4);

let offset = 6 + 16 * gambar.length;
const entri = [];
for (const buf of gambar) {
  const e = Buffer.alloc(16);
  const w = buf === png32 ? 32 : 16;
  e.writeUInt8(w === 256 ? 0 : w, 0);
  e.writeUInt8(w === 256 ? 0 : w, 1);
  e.writeUInt8(0, 2);
  e.writeUInt8(0, 3);
  e.writeUInt16LE(1, 4);
  e.writeUInt16LE(32, 6);
  e.writeUInt32LE(buf.length, 8);
  e.writeUInt32LE(offset, 12);
  offset += buf.length;
  entri.push(e);
}
fs.writeFileSync(`${SITE}/favicon.ico`, Buffer.concat([head, ...entri, ...gambar]));
console.log('ikon dibuat:', ukuran.length, 'png + favicon.ico');
