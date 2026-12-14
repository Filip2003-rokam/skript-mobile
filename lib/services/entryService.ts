import { supabase } from '../supabase';
import { t } from '../i18n';
import { getSession, signInAnonymously } from './authService';

// Ime, pa učesnik. Bez sesije prvo anonimna prijava, da triger napravi profil.
export async function enterWithName(eventId: string, fullName: string): Promise<void> {
  const name = fullName.trim();
  if (!name) throw new Error(t('entry.nameRequired'));
  let session = await getSession();
  if (!session) {
    session = await signInAnonymously(name);
    if (!session) throw new Error(t('errors.signedOut'));
  } else {
    const { error } = await supabase.from('profiles').update({ full_name: name }).eq('id', session.user.id);
    if (error) throw error;
  }
  const { error } = await supabase.from('event_attendees').upsert(
    { event_id: eventId, user_id: session.user.id },
    { onConflict: 'event_id,user_id' },
  );
  if (error) throw error;
}
