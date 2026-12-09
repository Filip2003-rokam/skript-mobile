// Naslovna slika eventa: gradijent i naziv, bez skidanja sa interneta.
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';
import { scriptsDir } from './env.ts';

const width = 1600;
const height = 900;
const boldFont = join(scriptsDir, '../node_modules/@expo-google-fonts/plus-jakarta-sans/700Bold/PlusJakartaSans_700Bold.ttf');
const regularFont = join(scriptsDir, '../node_modules/@expo-google-fonts/plus-jakarta-sans/400Regular/PlusJakartaSans_400Regular.ttf');

export type CoverInput = {
  file: string;
  title: string[];
  kicker: string;
  line: string;
  from: string;
  to: string;
};

function pango(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

async function textLayer(text: string, fontfile: string, size: number, maxWidth: number): Promise<Buffer> {
  return sharp({
    text: {
      text: `<span foreground="#FFFFFF" size="${size}">${pango(text)}</span>`,
      fontfile,
      rgba: true,
      width: maxWidth,
      dpi: 72,
    },
  })
    .png()
    .toBuffer();
}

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
  <circle cx="1420" cy="140" r="320" fill="#ffffff" fill-opacity="0.1"/>
  <circle cx="180" cy="820" r="260" fill="#000000" fill-opacity="0.14"/>
</svg>`;
  const layers: sharp.OverlayOptions[] = [];
  let top = 250;
  const kicker = await textLayer(input.kicker.toUpperCase(), regularFont, 22 * 1024, 1200);
  layers.push({ input: kicker, top, left: 96 });
  top += 88;
  for (const line of input.title) {
    const layer = await textLayer(line, boldFont, 68 * 1024, 1360);
    layers.push({ input: layer, top, left: 96 });
    top += 92;
  }
  top += 16;
  const line = await textLayer(input.line, regularFont, 28 * 1024, 1300);
  layers.push({ input: line, top, left: 96 });

  const dir = join(scriptsDir, 'showcase');
  mkdirSync(dir, { recursive: true });
  const out = join(dir, input.file);
  await sharp(Buffer.from(svg)).composite(layers).jpeg({ quality: 86 }).toFile(out);
  return out;
}
