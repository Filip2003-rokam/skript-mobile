import { supabase } from '../supabase';
import { getSession } from './authService';
import { t } from '../i18n';

// Privatna ocena predavanja. Baza pušta samo sopstveni red i tek kad predavanje počne.

export type MyRating = { stars: number; comment: string | null };

async function myId(): Promise<string> {
  const session = await getSession();
  if (!session) throw new Error(t('errors.signedOut'));
  return session.user.id;
}

export async function getMyRating(sessionId: string): Promise<MyRating | null> {
  const me = await myId();
  const { data, error } = await supabase
    .from('session_ratings')
    .select('stars, comment')
    .eq('user_id', me)
    .eq('session_id', sessionId)
    .maybeSingle();
  if (error) throw error;
  return (data as MyRating | null) ?? null;
}

export async function saveMyRating(sessionId: string, stars: number, comment: string): Promise<void> {
  const me = await myId();
  const { error } = await supabase
    .from('session_ratings')
    .upsert({ user_id: me, session_id: sessionId, stars, comment: comment.trim() || null }, { onConflict: 'user_id,session_id' });
  if (error) throw error;
}
