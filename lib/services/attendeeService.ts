import type { EventAttendeeProfile } from '../../types/database';
import { supabase } from '../supabase';
import { getSession } from './authService';
import { t } from '../i18n';

async function userId(): Promise<string> {
  const session = await getSession();
  if (!session) throw new Error(t('errors.signedOut'));
  return session.user.id;
}

export async function getMyEventProfile(eventId: string): Promise<EventAttendeeProfile | null> {
  const id = await userId();
  const { data, error } = await supabase
    .from('event_attendees')
    .select('why, role, company, offers, needs')
    .eq('event_id', eventId)
    .eq('user_id', id)
    .maybeSingle();
  if (error) throw error;
  return data;
}

export async function saveMyEventProfile(eventId: string, profile: EventAttendeeProfile): Promise<void> {
  const id = await userId();
  const { error } = await supabase.from('event_attendees').upsert(
    {
      event_id: eventId,
      user_id: id,
      why: profile.why,
      role: profile.role,
      company: profile.company,
      offers: profile.offers,
      needs: profile.needs,
    },
    { onConflict: 'event_id,user_id' },
  );
  if (error) throw error;
}

// „Ovde sam“: učesnik sam kaže da je sada na eventu. Pravila skora daju +1 osobi koja je u sali.
export async function getMyInRoom(eventId: string): Promise<boolean> {
  const id = await userId();
  const { data, error } = await supabase.from('event_attendees').select('in_room').eq('event_id', eventId).eq('user_id', id).maybeSingle();
  if (error) throw error;
  return Boolean((data as { in_room: boolean | null } | null)?.in_room);
}

export async function setMyInRoom(eventId: string, inRoom: boolean): Promise<void> {
  const id = await userId();
  const { error } = await supabase.from('event_attendees').update({ in_room: inRoom }).eq('event_id', eventId).eq('user_id', id);
  if (error) throw error;
}
