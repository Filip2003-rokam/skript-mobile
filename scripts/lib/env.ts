// Čitanje scripts/.env. Service role ključ ostaje u tom fajlu i ne ide u aplikaciju.
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const scriptsDir = join(dirname(fileURLToPath(import.meta.url)), '..');

export function loadEnv(path = join(scriptsDir, '.env')): Record<string, string> {
  if (!existsSync(path)) throw new Error('Nema scripts/.env. Kopiraj scripts/.env.example i popuni ga.');
  const env: Record<string, string> = {};
  for (const line of readFileSync(path, 'utf8').split(/\r?\n/)) {
    const trimmed = line.trim();
    const eq = trimmed.indexOf('=');
    if (!trimmed || trimmed.startsWith('#') || eq < 0) continue;
    env[trimmed.slice(0, eq).trim()] = trimmed.slice(eq + 1).trim().replace(/^(['"])(.*)\1$/, '$2');
  }
  return env;
}
