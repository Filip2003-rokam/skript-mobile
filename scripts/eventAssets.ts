import { existsSync } from 'node:fs';
import { extname, join } from 'node:path';

export const eventAssetsBucket = 'event-assets';

const imageExt = ['.png', '.svg'] as const;

export function mimeFor(file: string): string {
  const ext = extname(file).toLowerCase();
  if (ext === '.png') return 'image/png';
  if (ext === '.svg') return 'image/svg+xml';
  throw new Error(`Fajl ${file} nije PNG ili SVG.`);
}

export function storageObject(slug: string, kind: 'logo' | 'cover', file: string): string {
  return `${slug}/${kind}${extname(file).toLowerCase()}`;
}

export function findAsset(folder: string, kind: 'logo' | 'cover'): string | null {
  for (const ext of imageExt) {
    const file = join(folder, `${kind}${ext}`);
    if (existsSync(file)) return file;
  }
  return null;
}

export function slugOk(slug: string): boolean {
  return /^[a-z0-9]+(?:-[a-z0-9]+)*$/i.test(slug);
}
