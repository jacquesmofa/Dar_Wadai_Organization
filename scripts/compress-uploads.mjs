#!/usr/bin/env node
/**
 * Shrinks photos uploaded through the website editor (public/media/uploads/), in place:
 * same file name and format, at most 2000 px wide/high, good quality. Phone photos of 4–8 MB
 * become about 300–600 KB, so pages stay fast. Photos already small enough are left alone.
 * Run by the "Website robot" GitHub Action (needs: npm i --no-save sharp).
 */
import { readdirSync, statSync, writeFileSync, existsSync } from 'node:fs';
import { resolve, dirname, extname } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const dir = resolve(dirname(fileURLToPath(import.meta.url)), '../public/media/uploads');
const MAX = 2000, LIMIT = 450 * 1024;
let n = 0;
for (const name of existsSync(dir) ? readdirSync(dir) : []) {
  const ext = extname(name).toLowerCase();
  if (!['.jpg', '.jpeg', '.png', '.webp'].includes(ext)) continue;
  const file = resolve(dir, name);
  const size = statSync(file).size;
  const img = sharp(file, { failOn: 'none' }).rotate(); // rotate = respect the phone's orientation
  const { width = 0, height = 0 } = await sharp(file).metadata();
  if (size <= LIMIT && Math.max(width, height) <= MAX) continue;
  img.resize({ width: MAX, height: MAX, fit: 'inside', withoutEnlargement: true });
  const out = ext === '.png' ? await img.png({ compressionLevel: 9, palette: true, quality: 85 }).toBuffer()
    : ext === '.webp' ? await img.webp({ quality: 80 }).toBuffer()
    : await img.jpeg({ quality: 80, mozjpeg: true }).toBuffer();
  if (out.length < size) { writeFileSync(file, out); n++; console.log(`${name}: ${Math.round(size / 1024)} KB -> ${Math.round(out.length / 1024)} KB`); }
}
// The site serves .webp uploads in two sizes (name.webp + name-sm.webp, like /media/photos/): make the small one if missing.
let small = 0;
for (const name of existsSync(dir) ? readdirSync(dir) : []) {
  if (!name.endsWith('.webp') || name.endsWith('-sm.webp')) continue;
  const sm = resolve(dir, name.replace(/\.webp$/, '-sm.webp'));
  if (existsSync(sm)) continue;
  writeFileSync(sm, await sharp(resolve(dir, name), { failOn: 'none' }).rotate().resize({ width: 560, withoutEnlargement: true }).webp({ quality: 76 }).toBuffer());
  small++;
}
console.log(`Compressed ${n} uploaded photo(s); made ${small} small version(s).`);
