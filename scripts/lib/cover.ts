// Naslovna slika eventa: gradijent i meki oblici, bez teksta. Ime crta aplikacija.
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';
import { scriptsDir } from './env.ts';

const width = 1600;
const height = 900;

export type CoverInput = {
  file: string;
  from: string;
  to: string;
};

export async function writeCover(input: CoverInput): Promise<string> {
  const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${input.from}"/>
      <stop offset="100%" stop-color="${input.to}"/>
    </linearGradient>
  </defs>
  <rect width="${width}" height="${height}" fill="url(#g)"/>
  <circle cx="1380" cy="120" r="360" fill="#ffffff" fill-opacity="0.12"/>
  <ellipse cx="820" cy="980" rx="980" ry="300" fill="#ffffff" fill-opacity="0.08"/>
  <circle cx="140" cy="760" r="280" fill="#000000" fill-opacity="0.14"/>
</svg>`;
  const dir = join(scriptsDir, 'showcase');
  mkdirSync(dir, { recursive: true });
  const out = join(dir, input.file);
  await sharp(Buffer.from(svg)).jpeg({ quality: 86 }).toFile(out);
  return out;
}
