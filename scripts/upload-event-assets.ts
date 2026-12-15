// Otprema logo i naslovnu u Storage event-assets/<slug>/ i upisuje javni URL u events.
// npx tsx scripts/upload-event-assets.ts
// npx tsx scripts/upload-event-assets.ts founders-week-belgrade
// npx tsx scripts/upload-event-assets.ts the5 put/logo.svg put/cover.png
// Bez navedenih fajlova čita scripts/data/assets/<slug>/logo.{png,svg} i cover.{png,svg}.
// Event bez fajla se preskače. Service role je u scripts/.env.
import { existsSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import type { SupabaseClient } from '@supabase/supabase-js';
import { adminClient } from './lib/admin.ts';
import { loadEnv, scriptsDir } from './lib/env.ts';
import { eventAssetsBucket, findAsset, mimeFor, slugOk, storageObject } from './eventAssets.ts';

const assetsDir = join(scriptsDir, 'data', 'assets');

type Kind = 'logo' | 'cover';

async function ensureBucket(supabase: SupabaseClient): Promise<void> {
  const { data, error } = await supabase.storage.getBucket(eventAssetsBucket);
  if (error || !data) {
    throw new Error('Nema Storage foldera event-assets. Pokreni migraciju 018 (npx supabase db push --linked).');
  }
}

async function uploadFile(supabase: SupabaseClient, slug: string, kind: Kind, file: string): Promise<string> {
  const path = storageObject(slug, kind, file);
  const body = readFileSync(file);
  const { error } = await supabase.storage.from(eventAssetsBucket).upload(path, body, {
    contentType: mimeFor(file),
    upsert: true,
  });
  if (error) throw new Error(`${kind} za ${slug} nije otpremljen: ${error.message}`);
  return supabase.storage.from(eventAssetsBucket).getPublicUrl(path).data.publicUrl;
}

async function uploadEvent(supabase: SupabaseClient, slug: string, logo?: string, cover?: string): Promise<string> {
  if (!slugOk(slug)) throw new Error(`Slug „${slug}“ nije ispravan.`);
  const { data: event, error } = await supabase.from('events').select('id').eq('slug', slug).maybeSingle();
  if (error) throw new Error(error.message);
  if (!event) throw new Error(`Nema eventa ${slug}.`);

  const folder = join(assetsDir, slug);
  const logoFile = logo ? resolve(logo) : findAsset(folder, 'logo');
  const coverFile = cover ? resolve(cover) : findAsset(folder, 'cover');
  if (logo && !existsSync(logoFile!)) throw new Error(`Nema fajla ${logoFile}.`);
  if (cover && !existsSync(coverFile!)) throw new Error(`Nema fajla ${coverFile}.`);
  if (!logoFile && !coverFile) return `nema fajlova u ${folder}`;

  const patch: { logo_url?: string; cover_url?: string } = {};
  if (logoFile) patch.logo_url = await uploadFile(supabase, slug, 'logo', logoFile);
  if (coverFile) patch.cover_url = await uploadFile(supabase, slug, 'cover', coverFile);
  const { error: updateError } = await supabase.from('events').update(patch).eq('slug', slug);
  if (updateError) throw new Error(updateError.message);
  const parts = [
    patch.logo_url ? 'logo' : null,
    patch.cover_url ? 'naslovna' : null,
  ].filter(Boolean);
  return `${slug}: ${parts.join(' i ')}`;
}

async function main() {
  const positional = process.argv.slice(2).filter((arg) => !arg.startsWith('--'));
  const env = loadEnv();
  const supabase = adminClient(env);
  await ensureBucket(supabase);

  if (positional.length >= 2) {
    console.log(await uploadEvent(supabase, positional[0], positional[1], positional[2]));
    return;
  }

  let slugs: string[];
  if (positional[0]) {
    slugs = [positional[0]];
  } else {
    const { data, error } = await supabase.from('events').select('slug');
    if (error) throw new Error(error.message);
    slugs = (data ?? []).map((row) => row.slug as string);
  }
  if (positional[0] && !slugOk(positional[0])) throw new Error(`Slug „${positional[0]}“ nije ispravan.`);
  if (slugs.length === 0) {
    console.log('Nema eventa u bazi.');
    return;
  }

  let done = 0;
  let skipped = 0;
  for (const slug of slugs) {
    const result = await uploadEvent(supabase, slug);
    if (result.startsWith('nema fajlova')) {
      skipped += 1;
      console.log(`preskočen ${slug} (nema logo ni naslovnu u scripts/data/assets/${slug})`);
    } else {
      done += 1;
      console.log(result);
    }
  }
  console.log(`Gotovo: ${done} otpremljeno, ${skipped} preskočeno.`);
}

main().catch((cause) => {
  console.error(cause instanceof Error ? cause.message : cause);
  process.exit(1);
});
